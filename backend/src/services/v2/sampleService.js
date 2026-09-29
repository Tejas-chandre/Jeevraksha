const mongoose = require('mongoose');
const RoleRecord = require('../../models/RoleRecord');
const User = require('../../models/User');
const Sample = require('../../models/Sample');
const LabResult = require('../../models/LabResult');
const Case = require('../../models/Case');
const {
  nextSampleId,
  nextLabReportId,
  resolveLaboratory,
  writeNotification,
  writeAudit,
} = require('../integrationService');
const {
  findCaseRecord,
  canAccessCase,
  appendCaseTimeline,
  transitionCase,
} = require('./caseService');
const { createHealthEvent } = require('./healthEventService');
const { evaluateRisk } = require('./riskService');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');
const { clean, randomId } = require('./domainUtils');

const SAMPLE_STATUSES = new Set([
  'REQUESTED', 'COLLECTED', 'IN_TRANSIT', 'RECEIVED', 'PROCESSING', 'REPORTED', 'REJECTED',
]);

const assertSampleCollectionActor = (actor) => {
  const role = canonicalRole(actor?.role);
  if (![CANONICAL_ROLES.PARAVETERINARY, CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.SYSTEM].includes(role)) {
    throw Object.assign(new Error('Only an authorized Veterinary or Para-veterinary Worker may register a diagnostic sample.'), { statusCode: 403, code: 'SAMPLE_COLLECTION_FORBIDDEN' });
  }
  return role;
};

const normalizeCustodyAction = (value) => clean(value).toUpperCase().replace(/[\s-]+/g, '_');

const custodyPolicy = (role, action, requestedStatus = '') => {
  const status = requestedStatus ? clean(requestedStatus).toUpperCase().replace(/[\s-]+/g, '_') : '';
  if (status && !SAMPLE_STATUSES.has(status)) {
    throw Object.assign(new Error('Invalid sample status.'), { statusCode: 400, code: 'INVALID_SAMPLE_STATUS' });
  }

  const isSystem = role === CANONICAL_ROLES.SYSTEM;
  if (role === CANONICAL_ROLES.PARAVETERINARY || role === CANONICAL_ROLES.VETERINARIAN || isSystem) {
    if (['TRANSFER', 'TRANSFERRED', 'DISPATCH', 'DISPATCHED', 'IN_TRANSIT'].includes(action)) {
      if (status && status !== 'IN_TRANSIT') {
        throw Object.assign(new Error('Sample transfer can only set status to IN_TRANSIT.'), { statusCode: 400, code: 'INVALID_SAMPLE_STATUS' });
      }
      return { status: 'IN_TRANSIT', caseStatus: '' };
    }
    if (!isSystem && role !== CANONICAL_ROLES.VETERINARIAN) {
      throw Object.assign(new Error('Para-veterinary workers may only dispatch/transfer collected samples.'), { statusCode: 403, code: 'SAMPLE_CUSTODY_FORBIDDEN' });
    }
  }

  if (role === CANONICAL_ROLES.LABORATORY || isSystem) {
    if (['RECEIVE', 'RECEIVED'].includes(action)) return { status: 'RECEIVED', caseStatus: 'LAB_PENDING' };
    if (['START_TESTING', 'TESTING', 'PROCESS', 'PROCESSING', 'TESTING_UPDATED'].includes(action)) return { status: 'PROCESSING', caseStatus: 'LAB_PENDING' };
    if (['REJECT', 'REJECTED'].includes(action)) return { status: 'REJECTED', caseStatus: '' };
    throw Object.assign(new Error('Laboratory custody action must be RECEIVE, START_TESTING/PROCESSING, or REJECT.'), { statusCode: 400, code: 'INVALID_CUSTODY_ACTION' });
  }
  throw Object.assign(new Error('This role cannot change diagnostic sample custody.'), { statusCode: 403, code: 'SAMPLE_CUSTODY_FORBIDDEN' });
};

const assertCustodySequence = (sample, policy) => {
  const current = clean(sample?.status).toUpperCase();
  if (policy.status === 'IN_TRANSIT' && !['COLLECTED', 'IN_TRANSIT', 'REQUESTED'].includes(current)) {
    throw Object.assign(new Error(`Sample cannot be dispatched while status is ${current}.`), { statusCode: 409, code: 'INVALID_SAMPLE_TRANSITION' });
  }
  if (policy.status === 'RECEIVED' && !['COLLECTED', 'IN_TRANSIT', 'RECEIVED', 'REQUESTED'].includes(current)) {
    throw Object.assign(new Error(`Sample cannot be received while status is ${current}.`), { statusCode: 409, code: 'INVALID_SAMPLE_TRANSITION' });
  }
  if (policy.status === 'PROCESSING' && !['RECEIVED', 'PROCESSING'].includes(current)) {
    throw Object.assign(new Error('Laboratory must receive the sample before testing starts.'), { statusCode: 409, code: 'LAB_SAMPLE_NOT_RECEIVED' });
  }
  if (policy.status === 'REJECTED' && current === 'REPORTED') {
    throw Object.assign(new Error('A reported sample cannot be rejected after result publication.'), { statusCode: 409, code: 'INVALID_SAMPLE_TRANSITION' });
  }
};

const prepareCaseForCollection = async ({ caseRecord, actor }) => {
  let current = caseRecord.status;
  // Field collection is allowed after the case has reached clinical/field
  // review. Advance from initial reported/triaged states cleanly.
  if (current === 'REPORTED' || current === 'SUBMITTED' || current === 'NEW') {
    await transitionCase({ caseId: caseRecord.caseId, actor, nextStatus: 'FIELD_REVIEW', reason: 'Field review started for diagnostic sample referral.', eventType: 'FIELD_VISIT_STARTED', stage: 'Field review' });
    current = 'FIELD_REVIEW';
  } else if (current === 'TRIAGED' || current === 'ASSIGNED') {
    await transitionCase({ caseId: caseRecord.caseId, actor, nextStatus: 'FIELD_REVIEW', reason: 'Field visit started for diagnostic sample collection.', eventType: 'FIELD_VISIT_STARTED', stage: 'Field visit' });
    current = 'FIELD_REVIEW';
  }
  if (current === 'FIELD_REVIEW') {
    await transitionCase({ caseId: caseRecord.caseId, actor, nextStatus: 'SAMPLE_REQUESTED', reason: 'Diagnostic sample required during field review.', eventType: 'SAMPLE_REQUESTED', stage: 'Sample requested' });
    current = 'SAMPLE_REQUESTED';
  }
  if (current !== 'SAMPLE_REQUESTED') {
    throw Object.assign(new Error(`Sample collection is not valid while case is ${current}.`), { statusCode: 409, code: 'INVALID_CASE_TRANSITION' });
  }
};

const custodyEvent = ({ action, actor, location = '', notes = '' }) => ({
  eventId: randomId('CUST'),
  action: clean(action).toUpperCase(),
  actor: actor?._id || null,
  actorRole: clean(actor?.role),
  actorName: clean(actor?.fullName),
  timestamp: new Date(),
  location: clean(location),
  notes: clean(notes),
});

const sampleToApi = (doc) => {
  const s = doc?.toObject ? doc.toObject() : doc;
  if (!s) return null;
  return {
    ...s,
    id: s.sampleId,
    farmerId: String(s.owner || ''),
    collectorId: String(s.collector || ''),
    laboratoryId: s.laboratory ? String(s.laboratory) : '',
    custodyEvents: (s.custodyEvents || []).map((event) => ({
      ...event,
      actorId: event.actor ? String(event.actor) : '',
      timestamp: event.timestamp,
    })),
  };
};

const mirrorSample = async (sample, role, owner) => {
  const data = sampleToApi(sample);
  await RoleRecord.findOneAndUpdate(
    { owner, collection: 'samples', 'data.sampleId': sample.sampleId },
    { $set: { owner, role, collection: 'samples', data } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

const canAccessSample = async (actor, sample) => {
  if (!actor || !sample) return false;
  const role = canonicalRole(actor.role);
  const id = String(actor._id);
  if (role === CANONICAL_ROLES.SYSTEM) return true;
  if (role === CANONICAL_ROLES.FARMER) return String(sample.owner) === id;
  if (role === CANONICAL_ROLES.LABORATORY) return String(sample.laboratory || '') === id;
  if (role === CANONICAL_ROLES.VETERINARIAN || role === CANONICAL_ROLES.PARAVETERINARY || role === CANONICAL_ROLES.GOVERNMENT) {
    const c = await findCaseRecord(sample.caseId);
    return Boolean(c && await canAccessCase(actor, c));
  }
  return false;
};

const createSample = async ({ caseId, actor, payload = {} }) => {
  assertSampleCollectionActor(actor);
  const caseRecord = await findCaseRecord(caseId);
  if (!caseRecord) throw Object.assign(new Error('Case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
  if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });

  const clientSubmissionId = clean(payload.clientSubmissionId);
  if (clientSubmissionId) {
    const existing = await Sample.findOne({ owner: caseRecord.owner, clientSubmissionId });
    if (existing) return sampleToApi(existing);
  }

  const animalId = clean(payload.animalId || caseRecord.animalIds?.[0]);
  if (!animalId) throw Object.assign(new Error('animalId is required for a diagnostic sample.'), { statusCode: 400, code: 'SAMPLE_ANIMAL_REQUIRED' });
  if (!(caseRecord.animalIds || []).map(String).includes(animalId)) {
    throw Object.assign(new Error('Sample animal must belong to the selected canonical case.'), { statusCode: 400, code: 'CASE_ANIMAL_MISMATCH' });
  }
  const sampleType = clean(payload.sampleType || payload.specimen);
  if (!sampleType) throw Object.assign(new Error('sampleType is required.'), { statusCode: 400, code: 'SAMPLE_TYPE_REQUIRED' });

  await prepareCaseForCollection({ caseRecord, actor });
  const sampleId = await nextSampleId(caseId);
  const laboratory = await resolveLaboratory({
    requestedLabId: payload.laboratoryId,
    requestedLabName: payload.laboratoryName || payload.destinationLab,
    location: caseRecord.geography || {},
  });
  if (payload.laboratoryId && !laboratory) {
    throw Object.assign(new Error('Laboratory is located outside the case taluka or is not eligible. Cross-taluka referral is prohibited.'), { statusCode: 403, code: 'TALUKA_MISMATCH' });
  }

  const doc = await Sample.create({
    sampleId,
    caseId,
    owner: caseRecord.owner,
    animalId,
    species: clean(payload.species || caseRecord.species),
    sampleType,
    // Collection and dispatch are separate custody events. Assigning a lab does
    // not mean the sample has physically left the field worker's custody.
    status: 'COLLECTED',
    collector: actor._id,
    laboratory: laboratory?._id || null,
    collectionDate: payload.collectionDate ? new Date(payload.collectionDate) : new Date(),
    testRequired: clean(payload.testRequired),
    notes: clean(payload.notes),
    clientSubmissionId,
    custodyEvents: [custodyEvent({ action: 'COLLECTED', actor, location: payload.locationText, notes: payload.notes })],
    isDemo: Boolean(payload.isDemo),
    demoRunId: clean(payload.demoRunId),
  });

  await Case.updateOne({ caseId }, { $addToSet: { sampleIds: sampleId } });
  await transitionCase({
    caseId,
    actor,
    nextStatus: 'SAMPLE_COLLECTED',
    reason: `${sampleId} collected${laboratory ? ` and assigned to ${laboratory.fullName}` : ''}.`,
    eventKey: `sample:${sampleId}:collected`,
    eventType: 'SAMPLE_COLLECTED',
    stage: 'Sample collected',
    objectType: 'Sample',
    objectId: String(doc._id),
    sampleId,
    metadata: { sampleType, laboratoryId: laboratory?._id ? String(laboratory._id) : '' },
  });
  await mirrorSample(doc, actor.role, actor._id);
  if (laboratory) {
    await mirrorSample(doc, laboratory.role, laboratory._id);
    await writeNotification(laboratory, {
      title: 'Diagnostic sample assigned',
      message: `${sampleId} for case ${caseId} is ready for laboratory processing.`,
      type: 'Sample', severity: 'HIGH', caseId, sampleId,
      notificationKey: `v2-sample:${sampleId}`,
    });
  }

  await createHealthEvent({ ownerId: caseRecord.owner, actor, caseId, animalId, eventType: 'SAMPLE_COLLECTED', payload: { sampleId, sampleType, laboratoryId: laboratory?._id || null } });
  await writeAudit(actor, 'SAMPLE_CREATED', { caseId, sampleId, laboratoryId: laboratory?._id || null }, 'JeevRaksha 2.0');
  return sampleToApi(doc);
};

const findLabSample = async (sampleId, actor = null) => {
  const sample = await Sample.findOne({ sampleId: clean(sampleId) });
  if (!sample) return null;
  if (actor && !(await canAccessSample(actor, sample))) return null;
  return sample;
};

const listSamples = async ({ actor, caseId = '', status = '', page = 1, limit = 50 } = {}) => {
  const role = canonicalRole(actor?.role);
  const filter = {};
  if (caseId) filter.caseId = clean(caseId);
  if (status) {
    const normalized = clean(status).toUpperCase().replace(/\s+/g, '_');
    if (!SAMPLE_STATUSES.has(normalized)) throw Object.assign(new Error('Invalid sample status.'), { statusCode: 400, code: 'INVALID_SAMPLE_STATUS' });
    filter.status = normalized;
  }
  if (role === CANONICAL_ROLES.FARMER) filter.owner = actor._id;
  else if (role === CANONICAL_ROLES.LABORATORY) filter.laboratory = actor._id;
  else if (role === CANONICAL_ROLES.VETERINARIAN || role === CANONICAL_ROLES.PARAVETERINARY) {
    const cases = await Case.find(role === CANONICAL_ROLES.VETERINARIAN
      ? { assignedVeterinarian: actor._id }
      : { assignedParaveterinary: actor._id }).select('caseId').lean();
    filter.caseId = { $in: cases.map((c) => c.caseId).filter((id) => !caseId || id === caseId) };
  } else if (role === CANONICAL_ROLES.GOVERNMENT) {
    const profile = actor.profile || {};
    const caseFilter = {};
    const escape = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const scopes = [
      ['geography.state', profile.state],
      ['geography.district', profile.district],
      ['geography.block', profile.block || profile.taluka || profile.tehsil],
      ['geography.village', profile.village || profile.villageArea],
    ];
    for (const [field, value] of scopes) if (clean(value)) caseFilter[field] = new RegExp(`^${escape(clean(value))}$`, 'i');
    const ids = await Case.distinct('caseId', caseFilter);
    filter.caseId = caseId ? (ids.includes(clean(caseId)) ? clean(caseId) : { $in: [] }) : { $in: ids };
  } else if (role !== CANONICAL_ROLES.SYSTEM) {
    throw Object.assign(new Error('You are not authorized to list samples.'), { statusCode: 403, code: 'SAMPLE_ACCESS_DENIED' });
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    Sample.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    Sample.countDocuments(filter),
  ]);
  const caseIds = [...new Set(items.map((item) => item.caseId).filter(Boolean))];
  const userIds = [...new Set(items.flatMap((item) => [item.owner, item.collector, item.laboratory]).filter(Boolean).map(String))];
  const [caseRows, users] = await Promise.all([
    caseIds.length ? Case.find({ caseId: { $in: caseIds } }).select('caseId farmId geography priority assignedVeterinarian assignedParaveterinary').lean() : [],
    userIds.length ? User.find({ _id: { $in: userIds } }).select('_id fullName role profile').lean() : [],
  ]);
  const caseMap = new Map(caseRows.map((item) => [item.caseId, item]));
  const userMap = new Map(users.map((item) => [String(item._id), item]));
  const apiItems = items.map((item) => {
    const base = sampleToApi(item);
    const linkedCase = caseMap.get(item.caseId) || {};
    const owner = userMap.get(String(item.owner)) || {};
    const collector = userMap.get(String(item.collector)) || {};
    const laboratory = userMap.get(String(item.laboratory || '')) || {};
    return {
      ...base,
      farmerName: owner.fullName || '',
      farmId: linkedCase.farmId || '',
      state: linkedCase.geography?.state || '',
      district: linkedCase.geography?.district || '',
      block: linkedCase.geography?.block || '',
      village: linkedCase.geography?.village || '',
      priority: linkedCase.priority || 'UNASSESSED',
      animalType: item.species || '',
      referredBy: collector.fullName || '',
      collectorName: collector.fullName || '',
      laboratoryName: laboratory.fullName || '',
      veterinarianId: linkedCase.assignedVeterinarian ? String(linkedCase.assignedVeterinarian) : '',
      paraveterinaryId: linkedCase.assignedParaveterinary ? String(linkedCase.assignedParaveterinary) : '',
    };
  });
  return { items: apiItems, total, page: safePage, limit: safeLimit, pages: Math.ceil(total / safeLimit) };
};

const addCustody = async ({ sampleId, actor, action, location = '', notes = '', status = '' }) => {
  const sample = await findLabSample(sampleId, actor);
  if (!sample) throw Object.assign(new Error('Sample not found or not authorized.'), { statusCode: 404, code: 'SAMPLE_NOT_FOUND' });
  const role = canonicalRole(actor?.role);
  const normalizedAction = normalizeCustodyAction(action);
  if (!normalizedAction) throw Object.assign(new Error('Custody action is required.'), { statusCode: 400, code: 'CUSTODY_ACTION_REQUIRED' });
  const policy = custodyPolicy(role, normalizedAction, status);
  assertCustodySequence(sample, policy);

  // A laboratory may act only on a sample explicitly assigned to it. System
  // Authority can operate the simulator/test path, never an arbitrary Farmer.
  if (role === CANONICAL_ROLES.LABORATORY && String(sample.laboratory || '') !== String(actor._id)) {
    throw Object.assign(new Error('This sample is not assigned to your laboratory.'), { statusCode: 403, code: 'LAB_SAMPLE_SCOPE_DENIED' });
  }

  const caseRecord = await findCaseRecord(sample.caseId);
  if (!caseRecord) throw Object.assign(new Error('Canonical case for this sample was not found.'), { statusCode: 409, code: 'SAMPLE_CASE_NOT_FOUND' });
  if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized for this sample case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });
  if (policy.caseStatus && caseRecord.status !== policy.caseStatus) {
    const { TRANSITIONS } = require('./caseService');
    if (!TRANSITIONS[caseRecord.status]?.has(policy.caseStatus)) {
      throw Object.assign(new Error(`Laboratory action is not valid while case is ${caseRecord.status}.`), { statusCode: 409, code: 'INVALID_CASE_TRANSITION' });
    }
  }

  const event = custodyEvent({ action: normalizedAction, actor, location, notes });
  sample.custodyEvents.push(event);
  if (policy.status) sample.status = policy.status;
  if (policy.status === 'RECEIVED' && !sample.receivedAt) sample.receivedAt = new Date();
  await sample.save();
  await mirrorSample(sample, actor.role, actor._id);
  if (sample.laboratory && String(sample.laboratory) !== String(actor._id)) {
    const lab = await User.findById(sample.laboratory).select('role').lean();
    if (lab) await mirrorSample(sample, lab.role, lab._id);
  }

  if (policy.caseStatus) {
    await transitionCase({
      caseId: sample.caseId,
      actor,
      nextStatus: policy.caseStatus,
      reason: notes || `${sampleId}: ${normalizedAction.replace(/_/g, ' ').toLowerCase()}.`,
      eventKey: `sample:${sampleId}:custody:${event.eventId}`,
      eventType: normalizedAction === 'RECEIVE' || normalizedAction === 'RECEIVED' ? 'LAB_SAMPLE_RECEIVED' : 'LAB_TESTING_UPDATED',
      stage: normalizedAction === 'RECEIVE' || normalizedAction === 'RECEIVED' ? 'Laboratory receipt' : 'Laboratory testing',
      objectType: 'Sample',
      objectId: String(sample._id),
      sampleId,
      metadata: { sampleStatus: sample.status, custodyAction: normalizedAction },
    });
  } else {
    await appendCaseTimeline({
      caseId: sample.caseId,
      actor,
      stage: `Sample ${normalizedAction.replace(/_/g, ' ').toLowerCase()}`,
      eventKey: `sample:${sampleId}:custody:${event.eventId}`,
      sampleId,
      objectType: 'Sample',
      objectId: String(sample._id),
      details: notes || `${sampleId}: ${normalizedAction.replace(/_/g, ' ')}`,
      metadata: { sampleStatus: sample.status, custodyAction: normalizedAction },
    });
  }
  await writeAudit(actor, 'SAMPLE_CUSTODY_EVENT', { sampleId, caseId: sample.caseId, action: normalizedAction, status: sample.status }, 'JeevRaksha 2.0');
  return sampleToApi(sample);
};

const submitLabResult = async ({ sampleId, actor, payload = {} }) => {
  const role = canonicalRole(actor?.role);
  if (![CANONICAL_ROLES.LABORATORY, CANONICAL_ROLES.SYSTEM].includes(role)) throw Object.assign(new Error('Laboratory permission required.'), { statusCode: 403, code: 'LAB_PERMISSION_REQUIRED' });
  const sample = await findLabSample(sampleId, actor);
  if (!sample) throw Object.assign(new Error('Sample not found in this laboratory queue.'), { statusCode: 404, code: 'SAMPLE_NOT_FOUND' });
  if (role === CANONICAL_ROLES.LABORATORY && String(sample.laboratory || '') !== String(actor._id)) {
    throw Object.assign(new Error('This sample is not assigned to your laboratory.'), { statusCode: 403, code: 'LAB_SAMPLE_SCOPE_DENIED' });
  }

  const outcome = clean(payload.outcome || payload.status || payload.result).toUpperCase();
  if (!['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE', 'PENDING'].includes(outcome)) throw Object.assign(new Error('Lab outcome must be POSITIVE, NEGATIVE, INCONCLUSIVE or PENDING.'), { statusCode: 400, code: 'INVALID_LAB_OUTCOME' });
  if (role === CANONICAL_ROLES.LABORATORY) {
    if (outcome === 'PENDING' && !['RECEIVED', 'PROCESSING'].includes(sample.status)) {
      throw Object.assign(new Error('Laboratory must receive the sample before recording a pending test result.'), { statusCode: 409, code: 'LAB_SAMPLE_NOT_RECEIVED' });
    }
    if (outcome !== 'PENDING' && sample.status !== 'PROCESSING') {
      throw Object.assign(new Error('Laboratory testing must be started before a final result can be published.'), { statusCode: 409, code: 'LAB_TEST_NOT_STARTED' });
    }
  }
  const caseRecord = await findCaseRecord(sample.caseId);
  if (!caseRecord) throw Object.assign(new Error('Canonical case for this sample was not found.'), { statusCode: 409, code: 'SAMPLE_CASE_NOT_FOUND' });
  if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized for this sample case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });
  const requiredCaseStatus = outcome === 'PENDING' ? 'LAB_PENDING' : 'LAB_RESULT';
  const { TRANSITIONS } = require('./caseService');
  if (caseRecord.status !== requiredCaseStatus && !TRANSITIONS[caseRecord.status]?.has(requiredCaseStatus)) {
    throw Object.assign(new Error(`Lab result cannot be recorded while case is ${caseRecord.status}.`), { statusCode: 409, code: 'INVALID_CASE_TRANSITION' });
  }

  // A published sample has one current result record. Re-submitting the same
  // outcome updates that record instead of producing duplicate reports.
  let result = await LabResult.findOne({ sampleId: sample.sampleId }).sort({ createdAt: -1 });
  if (!result) {
    const labResultId = await nextLabReportId(sample.caseId);
    result = new LabResult({
      labResultId, caseId: sample.caseId, sampleId: sample.sampleId, owner: sample.owner,
      animalId: sample.animalId, laboratory: actor._id, outcome,
    });
  }
  result.outcome = outcome;
  result.result = clean(payload.result || outcome);
  result.findings = clean(payload.findings);
  result.testName = clean(payload.testName || sample.testRequired);
  result.method = clean(payload.method);
  result.testedAt = payload.testedAt ? new Date(payload.testedAt) : new Date();
  result.notes = clean(payload.notes);
  result.publishedAt = outcome === 'PENDING' ? null : new Date();
  result.modelAssisted = false;
  result.isDemo = Boolean(sample.isDemo);
  await result.save();

  sample.status = outcome === 'PENDING' ? 'PROCESSING' : 'REPORTED';
  sample.labResultId = result.labResultId;
  sample.custodyEvents.push(custodyEvent({ action: outcome === 'PENDING' ? 'TESTING_UPDATED' : 'RESULT_PUBLISHED', actor, notes: payload.notes }));
  await sample.save();
  await Case.updateOne(
    { caseId: sample.caseId },
    { $addToSet: { labResultIds: result.labResultId, laboratoryIds: actor._id } }
  );
  await transitionCase({
    caseId: sample.caseId,
    actor,
    nextStatus: outcome === 'PENDING' ? 'LAB_PENDING' : 'LAB_RESULT',
    reason: `${outcome}: ${result.result}`,
    eventKey: `lab:${result.labResultId}:${outcome}`,
    eventType: outcome === 'PENDING' ? 'LAB_TESTING_UPDATED' : 'LAB_RESULT_PUBLISHED',
    stage: outcome === 'PENDING' ? 'Laboratory testing' : 'Lab result',
    objectType: 'LabResult',
    objectId: String(result._id),
    sampleId,
    metadata: { labReportId: result.labResultId, outcome, testName: result.testName },
  });
  await mirrorSample(sample, actor.role, actor._id);

  await RoleRecord.findOneAndUpdate(
    { owner: actor._id, collection: 'results', 'data.resultId': result.labResultId },
    { $set: { owner: actor._id, role: actor.role, collection: 'results', data: {
      id: result.labResultId, resultId: result.labResultId, labReportId: result.labResultId,
      sampleId: sample.sampleId, caseId: sample.caseId, farmerId: String(sample.owner), animalId: sample.animalId,
      outcome, result: result.result, findings: result.findings, testName: result.testName, method: result.method,
      testedAt: result.testedAt, laboratoryId: String(actor._id), laboratoryName: actor.fullName,
      verification: outcome === 'PENDING' ? 'Pending' : 'Published', notes: result.notes,
    } } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await createHealthEvent({ ownerId: sample.owner, actor, caseId: sample.caseId, animalId: sample.animalId, eventType: 'LAB_RESULT', severity: outcome === 'POSITIVE' ? 'HIGH' : '', payload: { sampleId, labReportId: result.labResultId, outcome, findings: result.findings } });

  let risk = null;
  if (outcome !== 'PENDING') {
    try { risk = await evaluateRisk({ caseId: sample.caseId, ownerId: sample.owner, animalId: sample.animalId, trigger: 'LAB_RESULT', actor }); } catch (error) { console.warn('Lab risk reevaluation failed:', error.message); }
  }
  const updatedCase = await findCaseRecord(sample.caseId);
  if (updatedCase?.assignedVeterinarian) {
    await writeNotification(updatedCase.assignedVeterinarian, {
      title: 'Laboratory result available',
      message: `${sample.sampleId} result: ${outcome} for case ${sample.caseId}. Review the verified laboratory evidence and next clinical action.`,
      type: 'Lab Result', severity: outcome === 'POSITIVE' ? 'HIGH' : 'INFO', caseId: sample.caseId, sampleId,
      notificationKey: `v2-lab:${result.labResultId}:vet`,
    });
  }
  await writeNotification(sample.owner, {
    title: 'Laboratory result available', message: `${sample.sampleId} result: ${outcome}. Please follow veterinarian guidance.`,
    type: 'Lab Result', severity: outcome === 'POSITIVE' ? 'HIGH' : 'INFO', caseId: sample.caseId, sampleId,
    notificationKey: `v2-lab:${result.labResultId}`,
  });
  await writeAudit(actor, 'LAB_RESULT_PUBLISHED', { caseId: sample.caseId, sampleId, labReportId: result.labResultId, outcome }, 'JeevRaksha 2.0');
  return { result: result.toObject(), risk };
};

const labResultToApi = (doc) => {
  const r = doc?.toObject ? doc.toObject() : doc;
  if (!r) return null;
  return {
    ...r,
    id: r.labResultId,
    resultId: r.labResultId,
    labReportId: r.labResultId,
    farmerId: r.owner ? String(r.owner) : '',
    laboratoryId: r.laboratory ? String(r.laboratory) : '',
    testType: r.testName,
    status: r.outcome === 'PENDING' ? 'PENDING' : 'REPORTED',
    verificationStatus: r.outcome === 'PENDING' ? 'PENDING' : 'PUBLISHED',
    testedOn: r.testedAt,
  };
};

const listLabResults = async ({ actor, caseId = '', sampleId = '', outcome = '', page = 1, limit = 50 } = {}) => {
  const role = canonicalRole(actor?.role);
  if (role === CANONICAL_ROLES.DEALER) throw Object.assign(new Error('Dealer access to clinical laboratory results is forbidden.'), { statusCode: 403, code: 'LAB_RESULT_ACCESS_DENIED' });
  const filter = {};
  if (caseId) filter.caseId = clean(caseId);
  if (sampleId) filter.sampleId = clean(sampleId);
  if (outcome) {
    const normalized = clean(outcome).toUpperCase();
    if (!['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE', 'PENDING'].includes(normalized)) throw Object.assign(new Error('Invalid laboratory outcome filter.'), { statusCode: 400, code: 'INVALID_LAB_OUTCOME' });
    filter.outcome = normalized;
  }
  if (role === CANONICAL_ROLES.FARMER) filter.owner = actor._id;
  else if (role === CANONICAL_ROLES.LABORATORY) filter.laboratory = actor._id;
  else if ([CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.PARAVETERINARY].includes(role)) {
    const cases = await Case.find(role === CANONICAL_ROLES.VETERINARIAN
      ? { assignedVeterinarian: actor._id }
      : { assignedParaveterinary: actor._id }).select('caseId').lean();
    const allowedIds = cases.map((item) => item.caseId);
    if (caseId && !allowedIds.includes(clean(caseId))) filter.caseId = { $in: [] };
    else if (!caseId) filter.caseId = { $in: allowedIds };
  } else if (role === CANONICAL_ROLES.GOVERNMENT) {
    const profile = actor.profile || {};
    const escape = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const caseFilter = {};
    for (const [field, value] of [
      ['geography.state', profile.state], ['geography.district', profile.district],
      ['geography.block', profile.block || profile.taluka || profile.tehsil], ['geography.village', profile.village || profile.villageArea],
    ]) if (clean(value)) caseFilter[field] = new RegExp(`^${escape(clean(value))}$`, 'i');
    const allowedIds = await Case.distinct('caseId', caseFilter);
    if (caseId && !allowedIds.includes(clean(caseId))) filter.caseId = { $in: [] };
    else if (!caseId) filter.caseId = { $in: allowedIds };
  } else if (role !== CANONICAL_ROLES.SYSTEM) {
    throw Object.assign(new Error('You are not authorized to list laboratory results.'), { statusCode: 403, code: 'LAB_RESULT_ACCESS_DENIED' });
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const [items, total] = await Promise.all([
    LabResult.find(filter).sort({ testedAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    LabResult.countDocuments(filter),
  ]);
  return { items: items.map(labResultToApi), total, page: safePage, limit: safeLimit, pages: Math.ceil(total / safeLimit) };
};

// Code 39 is deterministic and scanner-friendly for canonical sample IDs.
const CODE39 = { '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn','A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn','F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn','K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn','P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn','U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn','Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn','$':'nwnwnwnnn','/':'nwnwnnnwn','+':'nwnnnwnwn','%':'nnnwnwnwn' };
const barcodeSvg = (value) => {
  const text = `*${clean(value).toUpperCase().replace(/[^0-9A-Z.\- $/+%]/g, '')}*`;
  const narrow = 2, wide = 5, gap = 2, height = 70;
  let x = 10; const bars = [];
  for (const ch of text) {
    const pattern = CODE39[ch] || CODE39['-'];
    pattern.split('').forEach((kind, i) => { const w = kind === 'w' ? wide : narrow; if (i % 2 === 0) bars.push(`<rect x="${x}" y="10" width="${w}" height="${height}"/>`); x += w; });
    x += gap;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x+10}" height="110" viewBox="0 0 ${x+10} 110"><rect width="100%" height="100%" fill="white"/><g fill="black">${bars.join('')}</g><text x="${(x+10)/2}" y="98" font-family="monospace" font-size="14" text-anchor="middle">${text.slice(1,-1)}</text></svg>`;
};

module.exports = {
  createSample,
  addCustody,
  submitLabResult,
  findLabSample,
  listSamples,
  listLabResults,
  canAccessSample,
  barcodeSvg,
  custodyEvent,
};
