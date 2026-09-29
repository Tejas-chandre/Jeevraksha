const ContainmentZone = require('../../models/ContainmentZone');
const Campaign = require('../../models/Campaign');
const FollowUp = require('../../models/FollowUp');
const Case = require('../../models/Case');
const Cluster = require('../../models/Cluster');
const User = require('../../models/User');
const { randomId, clean } = require('./domainUtils');
const { appendCaseTimeline, findCaseRecord, canAccessCase, sameJurisdiction, TRANSITIONS, transitionCase } = require('./caseService');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');
const { createAlert } = require('./alertService');
const { nextFollowUpId, writeAudit, writeNotification } = require('../integrationService');

const roleOf = (actor) => canonicalRole(actor?.role);
const isSystem = (actor) => roleOf(actor) === CANONICAL_ROLES.SYSTEM;
const CONTAINMENT_STATUSES = new Set(['ACTIVE', 'LIFTED', 'EXPIRED']);
const CAMPAIGN_STATUSES = new Set(['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED']);

const validateAssignedWorkers = async (assignedWorkers = [], targetGeography = {}) => {
  const mongoose = require('mongoose');
  const ids = [...new Set((assignedWorkers || []).map(String).filter(Boolean))];
  if (!ids.length) return [];
  if (ids.some((id) => !mongoose.isValidObjectId(id))) {
    throw Object.assign(new Error('assignedWorkers contains an invalid user ID.'), { statusCode: 400, code: 'INVALID_ASSIGNED_WORKER' });
  }
  const users = await User.find({ _id: { $in: ids }, status: 'active' }).select('_id role profile').lean();
  if (users.length !== ids.length) {
    throw Object.assign(new Error('Every assigned campaign worker must be an active JeevRaksha user.'), { statusCode: 400, code: 'INVALID_ASSIGNED_WORKER' });
  }
  for (const user of users) {
    const role = canonicalRole(user.role);
    if (![CANONICAL_ROLES.PARAVETERINARY, CANONICAL_ROLES.VETERINARIAN].includes(role)) {
      throw Object.assign(new Error('Vaccination campaigns may only be assigned to active para-veterinary workers or veterinarians.'), { statusCode: 400, code: 'INVALID_ASSIGNED_WORKER_ROLE' });
    }
    const workerGeo = user.profile || {};
    const hasWorkerGeo = ['state', 'district', 'block', 'taluka', 'tehsil', 'village', 'villageArea'].some((key) => clean(workerGeo[key]));
    const hasTargetGeo = Object.values(targetGeography || {}).some((value) => clean(value));
    if (hasWorkerGeo && hasTargetGeo && !sameJurisdiction(workerGeo, targetGeography)) {
      throw Object.assign(new Error('An assigned campaign worker is outside the target campaign geography.'), { statusCode: 403, code: 'WORKER_OUTSIDE_CAMPAIGN_SCOPE' });
    }
  }
  return users.map((u) => u._id);
};

const assertGovernmentJurisdiction = async (actor, geography = {}, { caseId = '', clusterId = '' } = {}) => {
  if (isSystem(actor)) return;
  if (roleOf(actor) !== CANONICAL_ROLES.GOVERNMENT) {
    throw Object.assign(new Error('Government Veterinary Authority permission required.'), { statusCode: 403, code: 'GOVERNMENT_ROLE_REQUIRED' });
  }
  if (caseId) {
    const caseRecord = await findCaseRecord(caseId);
    if (!caseRecord) throw Object.assign(new Error('Case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
    if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('Case is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
  }
  if (clusterId) {
    const cluster = await Cluster.findOne({ clusterId }).lean();
    if (!cluster) throw Object.assign(new Error('Cluster not found.'), { statusCode: 404, code: 'CLUSTER_NOT_FOUND' });
    if (!sameJurisdiction(actor.profile || {}, cluster.geography || {})) throw Object.assign(new Error('Cluster is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
  }
  if (geography && Object.values(geography).some(Boolean) && !sameJurisdiction(actor.profile || {}, geography)) {
    throw Object.assign(new Error('Requested geography is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
  }
};

const scopedGeographyFilter = (actor, prefix = 'geography') => {
  if (isSystem(actor)) return {};
  const profile = actor?.profile || {};
  const out = {};
  const escape = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const entries = [
    ['state', profile.state], ['district', profile.district],
    ['block', profile.block || profile.taluka || profile.tehsil], ['village', profile.village || profile.villageArea],
  ];
  for (const [key, value] of entries) if (clean(value)) out[`${prefix}.${key}`] = new RegExp(`^${escape(clean(value))}$`, 'i');
  return out;
};

const createContainment = async ({ actor, payload = {} }) => {
  if (!clean(payload.reason)) throw Object.assign(new Error('Containment reason is required.'), { statusCode: 400 });
  if (!payload.caseId && !payload.clusterId) throw Object.assign(new Error('caseId or clusterId is required.'), { statusCode: 400 });
  await assertGovernmentJurisdiction(actor, payload.geography || {}, { caseId: clean(payload.caseId), clusterId: clean(payload.clusterId) });
  const doc = await ContainmentZone.create({ zoneId: randomId('ZONE'), caseId: clean(payload.caseId), clusterId: clean(payload.clusterId), createdBy: actor._id,
    geography: payload.geography || {}, geometry: payload.geometry || null, startDate: payload.startDate || new Date(), endDate: payload.endDate || null,
    reason: clean(payload.reason), movementRestriction: clean(payload.movementRestriction), status: 'ACTIVE', isDemo: Boolean(payload.isDemo) });
  if (doc.caseId) {
    await Case.updateOne({ caseId: doc.caseId }, { $addToSet: { containmentZoneIds: doc.zoneId } });
    const caseRecord = await findCaseRecord(doc.caseId);
    if (caseRecord && (caseRecord.status === 'CONTAINMENT' || TRANSITIONS[caseRecord.status]?.has('CONTAINMENT'))) {
      await transitionCase({
        caseId: doc.caseId,
        actor,
        nextStatus: 'CONTAINMENT',
        reason: doc.reason,
        eventKey: `containment:${doc.zoneId}`,
        eventType: 'CONTAINMENT_CREATED',
        stage: 'Containment planning',
        objectType: 'ContainmentZone',
        objectId: doc.zoneId,
        metadata: { zoneId: doc.zoneId, movementRestriction: doc.movementRestriction },
      });
    } else {
      await appendCaseTimeline({ caseId: doc.caseId, actor, stage: 'Containment planning', eventKey: `containment:${doc.zoneId}`, details: doc.reason, objectType: 'ContainmentZone', objectId: doc.zoneId, metadata: { zoneId: doc.zoneId, movementRestriction: doc.movementRestriction } });
    }
  }
  await createAlert({ actor, type: 'CONTAINMENT', severity: 'HIGH', title: 'Containment / movement restriction', message: doc.reason, caseId: doc.caseId, clusterId: doc.clusterId, recipientRole: 'Government Veterinary Authority', geography: doc.geography, metadata: { zoneId: doc.zoneId }, isDemo: doc.isDemo });
  await writeAudit(actor, 'CONTAINMENT_CREATED', { zoneId: doc.zoneId, caseId: doc.caseId, clusterId: doc.clusterId }, 'JeevRaksha 2.0');
  return doc.toObject();
};

const updateContainment = async ({ actor, zoneId, status, endDate, reason = '' }) => {
  const doc = await ContainmentZone.findOne({ zoneId });
  if (!doc) throw Object.assign(new Error('Containment zone not found.'), { statusCode: 404 });
  await assertGovernmentJurisdiction(actor, doc.geography || {}, { caseId: doc.caseId, clusterId: doc.clusterId });
  if (status) {
    const nextStatus = clean(status).toUpperCase();
    if (!CONTAINMENT_STATUSES.has(nextStatus)) throw Object.assign(new Error('Invalid containment status.'), { statusCode: 400, code: 'INVALID_CONTAINMENT_STATUS' });
    doc.status = nextStatus;
  }
  if (endDate) doc.endDate = new Date(endDate);
  await doc.save();
  if (doc.caseId) await appendCaseTimeline({ caseId: doc.caseId, actor, stage: 'Containment updated', eventKey: `containment:${zoneId}:${Date.now()}`, details: reason || `${zoneId} is now ${doc.status}.`, metadata: { zoneId, status: doc.status } });
  await writeAudit(actor, 'CONTAINMENT_UPDATED', { zoneId, status: doc.status, reason }, 'JeevRaksha 2.0');
  return doc.toObject();
};

const createCampaign = async ({ actor, payload = {} }) => {
  if (!clean(payload.diseaseName) || !payload.startDate || !payload.endDate) throw Object.assign(new Error('diseaseName, startDate and endDate are required.'), { statusCode: 400 });
  const startDate = new Date(payload.startDate);
  const endDate = new Date(payload.endDate);
  if (Number.isNaN(startDate.valueOf()) || Number.isNaN(endDate.valueOf()) || endDate < startDate) throw Object.assign(new Error('Campaign dates are invalid.'), { statusCode: 400, code: 'INVALID_CAMPAIGN_DATES' });
  await assertGovernmentJurisdiction(actor, payload.targetGeography || {}, { caseId: clean(payload.caseId), clusterId: clean(payload.clusterId) });
  const campaignStatus = clean(payload.status || 'PLANNED').toUpperCase();
  if (!CAMPAIGN_STATUSES.has(campaignStatus)) throw Object.assign(new Error('Invalid campaign status.'), { statusCode: 400, code: 'INVALID_CAMPAIGN_STATUS' });
  const targetPopulation = Number(payload.targetPopulation || 0);
  const dosesAdministered = Number(payload.dosesAdministered || 0);
  if (!Number.isFinite(targetPopulation) || targetPopulation < 0 || !Number.isFinite(dosesAdministered) || dosesAdministered < 0) {
    throw Object.assign(new Error('Campaign population and dose counts must be non-negative numbers.'), { statusCode: 400, code: 'INVALID_CAMPAIGN_COUNTS' });
  }
  const assignedWorkers = await validateAssignedWorkers(payload.assignedWorkers || [], payload.targetGeography || {});
  const doc = await Campaign.create({ campaignId: randomId('VAC-CAMP'), diseaseId: clean(payload.diseaseId), diseaseName: clean(payload.diseaseName), targetSpecies: payload.targetSpecies || [], targetGeography: payload.targetGeography || {}, startDate, endDate, targetPopulation, assignedWorkers, dosesAdministered, status: campaignStatus, createdBy: actor._id, caseId: clean(payload.caseId), clusterId: clean(payload.clusterId), isDemo: Boolean(payload.isDemo) });
  if (doc.caseId) {
    await Case.updateOne({ caseId: doc.caseId }, { $addToSet: { campaignIds: doc.campaignId } });
    await appendCaseTimeline({ caseId: doc.caseId, actor, stage: 'Vaccination campaign', eventKey: `campaign:${doc.campaignId}`, details: `${doc.diseaseName} campaign created.`, objectType: 'Campaign', objectId: doc.campaignId, metadata: { campaignId: doc.campaignId, targetPopulation: doc.targetPopulation } });
  }
  await writeAudit(actor, 'VACCINATION_CAMPAIGN_CREATED', { campaignId: doc.campaignId, caseId: doc.caseId, targetPopulation: doc.targetPopulation }, 'JeevRaksha 2.0');
  return doc.toObject();
};

const updateCampaignProgress = async ({ actor, campaignId, dosesAdministered, increment = 0, status }) => {
  const doc = await Campaign.findOne({ campaignId });
  if (!doc) throw Object.assign(new Error('Campaign not found.'), { statusCode: 404 });
  await assertGovernmentJurisdiction(actor, doc.targetGeography || {}, { caseId: doc.caseId, clusterId: doc.clusterId });
  const directDoses = dosesAdministered != null ? Number(dosesAdministered) : null;
  const delta = Number(increment || 0);
  if ((directDoses != null && (!Number.isFinite(directDoses) || directDoses < 0)) || !Number.isFinite(delta)) {
    throw Object.assign(new Error('Vaccination dose counts must be valid non-negative numbers.'), { statusCode: 400, code: 'INVALID_CAMPAIGN_COUNTS' });
  }
  if (directDoses != null) doc.dosesAdministered = directDoses;
  else doc.dosesAdministered = Math.max(0, Number(doc.dosesAdministered || 0) + delta);
  if (status) {
    const nextStatus = clean(status).toUpperCase();
    if (!CAMPAIGN_STATUSES.has(nextStatus)) throw Object.assign(new Error('Invalid campaign status.'), { statusCode: 400, code: 'INVALID_CAMPAIGN_STATUS' });
    doc.status = nextStatus;
  }
  doc.coverage = doc.targetPopulation > 0 ? Math.min(100, (doc.dosesAdministered / doc.targetPopulation) * 100) : 0;
  await doc.save();
  await writeAudit(actor, 'VACCINATION_CAMPAIGN_PROGRESS', { campaignId, dosesAdministered: doc.dosesAdministered, coverage: doc.coverage }, 'JeevRaksha 2.0');
  return doc.toObject();
};

const createFollowUp = async ({ actor, caseId, payload = {} }) => {
  const caseRecord = await findCaseRecord(caseId);
  if (!caseRecord) throw Object.assign(new Error('Case not found.'), { statusCode: 404 });
  if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403 });
  const outcome = clean(payload.outcome || 'ONGOING').toUpperCase();
  if (!['ONGOING', 'RECOVERING', 'FAILED', 'RECOVERED'].includes(outcome)) throw Object.assign(new Error('Invalid follow-up outcome.'), { statusCode: 400 });
  const id = await nextFollowUpId(caseId);
  const scheduledDate = payload.scheduledDate ? new Date(payload.scheduledDate) : new Date();
  if (Number.isNaN(scheduledDate.valueOf())) throw Object.assign(new Error('Invalid follow-up date.'), { statusCode: 400 });
  const assignedUser = payload.assignedUserId || actor._id;
  if (!assignedUser || !require('mongoose').isValidObjectId(assignedUser)) throw Object.assign(new Error('Invalid assigned follow-up user.'), { statusCode: 400, code: 'INVALID_ASSIGNEE' });
  const assignee = await User.findById(assignedUser).select('_id role status').lean();
  if (!assignee || assignee.status !== 'active') throw Object.assign(new Error('Assigned follow-up user is not active.'), { statusCode: 400, code: 'INVALID_ASSIGNEE' });
  const assigneeRole = canonicalRole(assignee.role);
  if (![CANONICAL_ROLES.FARMER, CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.PARAVETERINARY].includes(assigneeRole)) throw Object.assign(new Error('Follow-ups may only be assigned to the Farmer, Veterinarian, or Para-veterinary Worker.'), { statusCode: 400, code: 'INVALID_ASSIGNEE_ROLE' });
  if (assigneeRole === CANONICAL_ROLES.FARMER && String(assignedUser) !== String(caseRecord.owner)) throw Object.assign(new Error('A follow-up can only be assigned to the case owner Farmer.'), { statusCode: 403, code: 'ASSIGNEE_SCOPE_DENIED' });
  const rec = await FollowUp.create({
    followUpId: id,
    caseId,
    owner: caseRecord.owner,
    animalId: clean(payload.animalId || caseRecord.animalIds?.[0]),
    assignedUser,
    scheduledDate,
    status: outcome,
    symptoms: Array.isArray(payload.symptoms) ? payload.symptoms : [],
    treatmentResponse: clean(payload.treatmentResponse),
    sensorChanges: payload.sensorChanges || {},
    notes: clean(payload.notes),
    evidenceIds: Array.isArray(payload.evidenceIds) ? payload.evidenceIds : [],
    outcome,
    createdBy: actor._id,
    isDemo: Boolean(payload.isDemo),
  });
  const canEnterFollowUp = caseRecord.status === 'FOLLOW_UP' || TRANSITIONS[caseRecord.status]?.has('FOLLOW_UP');
  await Case.updateOne({ caseId }, { $addToSet: { followUpIds: id } });
  const actorRole = roleOf(actor);
  const actorCanTransitionFollowUp = [CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.PARAVETERINARY, CANONICAL_ROLES.SYSTEM].includes(actorRole);
  if (canEnterFollowUp && actorCanTransitionFollowUp) {
    await transitionCase({
      caseId,
      actor,
      nextStatus: 'FOLLOW_UP',
      reason: `Follow-up ${id} scheduled.`,
      eventKey: `followup:${id}:scheduled`,
      eventType: 'FOLLOWUP_SCHEDULED',
      stage: 'Follow-up scheduled',
      objectType: 'FollowUp',
      objectId: id,
      metadata: { followUpId: id, scheduledDate, outcome },
    });
  } else {
    await appendCaseTimeline({ caseId, actor, stage: 'Follow-up scheduled', eventKey: `followup:${id}:scheduled`, details: `Follow-up ${id} scheduled.`, objectType: 'FollowUp', objectId: id, metadata: { followUpId: id, scheduledDate, outcome } });
  }
  await writeNotification(caseRecord.owner, { title: 'Follow-up scheduled', message: `Follow-up for case ${caseId} is scheduled for ${scheduledDate.toLocaleDateString('en-IN')}.`, type: 'Follow-up', severity: 'INFO', caseId, notificationKey: `followup:${id}` });
  await writeAudit(actor, 'FOLLOWUP_CREATED', { caseId, followUpId: id }, 'JeevRaksha 2.0');
  return rec.toObject();
};

const updateFollowUp = async ({ actor, followUpId, payload = {} }) => {
  const rec = await FollowUp.findOne({ followUpId });
  if (!rec) throw Object.assign(new Error('Follow-up not found.'), { statusCode: 404 });
  const caseRecord = await findCaseRecord(rec.caseId);
  if (!caseRecord || !(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized for this follow-up.'), { statusCode: 403 });
  const outcome = clean(payload.outcome || rec.status || 'ONGOING').toUpperCase();
  if (!['ONGOING', 'RECOVERING', 'FAILED', 'RECOVERED'].includes(outcome)) throw Object.assign(new Error('Invalid follow-up outcome.'), { statusCode: 400 });
  rec.status = outcome;
  rec.outcome = outcome;
  if (Array.isArray(payload.symptoms)) rec.symptoms = payload.symptoms;
  if (payload.treatmentResponse !== undefined) rec.treatmentResponse = clean(payload.treatmentResponse);
  if (payload.sensorChanges && typeof payload.sensorChanges === 'object') rec.sensorChanges = payload.sensorChanges;
  if (payload.notes !== undefined) rec.notes = clean(payload.notes);
  if (Array.isArray(payload.evidenceIds)) rec.evidenceIds = payload.evidenceIds;
  if (outcome === 'RECOVERED') rec.completedAt = new Date();
  await rec.save();
  const clinicalRecovery = outcome === 'RECOVERED' && [CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.SYSTEM].includes(roleOf(actor));
  if (clinicalRecovery) {
    await transitionCase({
      caseId: rec.caseId,
      actor,
      nextStatus: 'RECOVERED',
      reason: payload.notes || `Follow-up ${followUpId} confirms recovery.`,
      eventKey: `followup:${followUpId}:recovered`,
      eventType: 'FOLLOWUP_RECOVERY_VERIFIED',
      stage: 'Recovery verified',
      objectType: 'FollowUp',
      objectId: followUpId,
      metadata: { followUpId, outcome, clinicalRecovery: true },
    });
  } else {
    await appendCaseTimeline({ caseId: rec.caseId, actor, stage: 'Follow-up', eventKey: `followup:${followUpId}:${Date.now()}`, details: payload.notes || `Follow-up outcome: ${outcome}${outcome === 'RECOVERED' ? ' (self/field-reported; veterinary confirmation pending)' : ''}`, objectType: 'FollowUp', objectId: followUpId, metadata: { followUpId, outcome, clinicalRecovery: false } });
  }
  await writeNotification(rec.owner, { title: 'Case follow-up updated', message: `Case ${rec.caseId} follow-up status: ${outcome}.`, type: 'Follow-up', severity: 'INFO', caseId: rec.caseId, notificationKey: `followup-update:${followUpId}:${outcome}` });
  await writeAudit(actor, 'FOLLOWUP_UPDATED', { caseId: rec.caseId, followUpId, outcome }, 'JeevRaksha 2.0');
  return rec.toObject();
};

const listFollowUps = async ({ actor, caseId = '', status = '', page = 1, limit = 50 } = {}) => {
  const role = roleOf(actor);
  if (![CANONICAL_ROLES.FARMER, CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.PARAVETERINARY, CANONICAL_ROLES.GOVERNMENT, CANONICAL_ROLES.SYSTEM].includes(role)) {
    throw Object.assign(new Error('This role cannot list follow-ups.'), { statusCode: 403, code: 'FOLLOWUP_LIST_FORBIDDEN' });
  }
  const filter = {};
  if (caseId) {
    const caseRecord = await findCaseRecord(caseId);
    if (!caseRecord) throw Object.assign(new Error('Case not found.'), { statusCode: 404 });
    if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403 });
    filter.caseId = caseId;
  } else if (role === CANONICAL_ROLES.FARMER) {
    filter.owner = actor._id;
  } else if (role === CANONICAL_ROLES.VETERINARIAN || role === CANONICAL_ROLES.PARAVETERINARY) {
    const assignmentField = role === CANONICAL_ROLES.VETERINARIAN ? 'assignedVeterinarian' : 'assignedParaveterinary';
    const caseIds = await Case.distinct('caseId', { [assignmentField]: actor._id });
    filter.$or = [{ assignedUser: actor._id }, { caseId: { $in: caseIds } }];
  } else if (role === CANONICAL_ROLES.GOVERNMENT) {
    const caseIds = await Case.distinct('caseId', scopedGeographyFilter(actor, 'geography'));
    filter.caseId = { $in: caseIds };
  }
  if (status) {
    const value = clean(status).toUpperCase();
    if (!['ONGOING', 'RECOVERING', 'FAILED', 'RECOVERED'].includes(value)) throw Object.assign(new Error('Invalid follow-up status.'), { statusCode: 400, code: 'INVALID_FOLLOWUP_STATUS' });
    filter.status = value;
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    FollowUp.find(filter).sort({ scheduledDate: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    FollowUp.countDocuments(filter),
  ]);
  return { items, total, page: safePage, limit: safeLimit, pages: Math.max(1, Math.ceil(total / safeLimit)) };
};

const listContainment = async ({ actor, status = '', district = '', isDemo, limit = 100 } = {}) => {
  const filter = { ...scopedGeographyFilter(actor, 'geography') };
  if (status) filter.status = clean(status).toUpperCase();
  if (district) {
    if (!isSystem(actor) && !sameJurisdiction(actor.profile || {}, { district })) throw Object.assign(new Error('Requested district is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
    filter['geography.district'] = clean(district);
  }
  if (typeof isDemo === 'boolean') filter.isDemo = isDemo;
  return ContainmentZone.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(limit) || 100, 500)).lean();
};

const listCampaigns = async ({ actor, status = '', district = '', isDemo, limit = 100 } = {}) => {
  const filter = { ...scopedGeographyFilter(actor, 'targetGeography') };
  if (status) filter.status = clean(status).toUpperCase();
  if (district) {
    if (!isSystem(actor) && !sameJurisdiction(actor.profile || {}, { district })) throw Object.assign(new Error('Requested district is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
    filter['targetGeography.district'] = clean(district);
  }
  if (typeof isDemo === 'boolean') filter.isDemo = isDemo;
  return Campaign.find(filter).sort({ startDate: -1 }).limit(Math.min(Number(limit) || 100, 500)).lean();
};

module.exports = { createContainment, updateContainment, listContainment, createCampaign, updateCampaignProgress, listCampaigns, createFollowUp, updateFollowUp, listFollowUps };
