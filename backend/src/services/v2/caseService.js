const mongoose = require('mongoose');
const Case = require('../../models/Case');
const RoleRecord = require('../../models/RoleRecord');
const User = require('../../models/User');
const Farm = require('../../models/Farm');
const Sample = require('../../models/Sample');
const { generateCanonicalCaseId, writeAudit } = require('../integrationService');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');
const { clean, lower, geoFrom, normalizeSymptoms, randomId } = require('./domainUtils');

const CASE_STATUSES = Object.freeze([
  'REPORTED', 'TRIAGED', 'ASSIGNED', 'FIELD_REVIEW', 'SAMPLE_REQUESTED', 'SAMPLE_COLLECTED',
  'LAB_PENDING', 'LAB_RESULT', 'VERIFIED', 'CONTAINMENT', 'TREATMENT', 'FOLLOW_UP', 'RECOVERED', 'CLOSED',
]);

const TRANSITIONS = Object.freeze({
  REPORTED: new Set(['TRIAGED', 'ASSIGNED', 'FIELD_REVIEW', 'CLOSED']),
  TRIAGED: new Set(['ASSIGNED', 'FIELD_REVIEW', 'SAMPLE_REQUESTED', 'VERIFIED', 'CLOSED']),
  ASSIGNED: new Set(['FIELD_REVIEW', 'SAMPLE_REQUESTED', 'VERIFIED', 'CLOSED']),
  FIELD_REVIEW: new Set(['SAMPLE_REQUESTED', 'VERIFIED', 'TREATMENT', 'FOLLOW_UP', 'CLOSED']),
  SAMPLE_REQUESTED: new Set(['SAMPLE_COLLECTED', 'FIELD_REVIEW', 'CLOSED']),
  SAMPLE_COLLECTED: new Set(['LAB_PENDING', 'LAB_RESULT', 'FIELD_REVIEW', 'CLOSED']),
  LAB_PENDING: new Set(['LAB_RESULT', 'CLOSED']),
  LAB_RESULT: new Set(['VERIFIED', 'CONTAINMENT', 'TREATMENT', 'FOLLOW_UP', 'CLOSED']),
  VERIFIED: new Set(['CONTAINMENT', 'TREATMENT', 'FOLLOW_UP', 'RECOVERED', 'CLOSED']),
  CONTAINMENT: new Set(['TREATMENT', 'FOLLOW_UP', 'RECOVERED', 'CLOSED']),
  TREATMENT: new Set(['FOLLOW_UP', 'RECOVERED', 'CLOSED']),
  FOLLOW_UP: new Set(['TREATMENT', 'RECOVERED', 'CLOSED']),
  RECOVERED: new Set(['FOLLOW_UP', 'CLOSED']),
  CLOSED: new Set([]),
});

const STATUS_ALIASES = Object.freeze({
  SUBMITTED: 'REPORTED',
  PENDING: 'REPORTED',
  PENDING_VERIFICATION: 'TRIAGED',
  ASSIGNED_TO_VET: 'ASSIGNED',
  VET_REVIEW: 'FIELD_REVIEW',
  UNDER_REVIEW: 'FIELD_REVIEW',
  INVESTIGATION: 'FIELD_REVIEW',
  FIELD_VISIT: 'FIELD_REVIEW',
  SAMPLE_REQUIRED: 'SAMPLE_REQUESTED',
  SAMPLE_RECEIVED: 'SAMPLE_COLLECTED',
  UNDER_TESTING: 'LAB_PENDING',
  RESULT_AVAILABLE: 'LAB_RESULT',
  CONFIRMED: 'VERIFIED',
  RESOLVED: 'RECOVERED',
  COMPLETED: 'CLOSED',
});

const normalizedStatusToken = (value) => clean(value).toUpperCase().replace(/[\s-]+/g, '_');

const normalizeCaseStatus = (value, { strict = true, fallback = 'REPORTED' } = {}) => {
  const raw = normalizedStatusToken(value);
  if (!raw) {
    if (!strict) return fallback;
    throw Object.assign(new Error('Case status is required.'), { statusCode: 400, code: 'CASE_STATUS_REQUIRED' });
  }
  const normalized = CASE_STATUSES.includes(raw) ? raw : STATUS_ALIASES[raw];
  if (!normalized) {
    if (!strict) return fallback;
    throw Object.assign(new Error(`Invalid case status: ${clean(value)}.`), {
      statusCode: 400,
      code: 'INVALID_CASE_STATUS',
      details: { allowed: CASE_STATUSES, aliases: Object.keys(STATUS_ALIASES) },
    });
  }
  return normalized;
};

const isCanonicalCaseId = (value) => /^JR-\d{4}-\d{6}$/.test(clean(value));

const sameJurisdiction = (profile = {}, location = {}) => {
  const checks = [
    ['state', location.state],
    ['district', location.district],
    ['block', location.block],
    ['village', location.village],
  ];
  for (const [key, value] of checks) {
    const scope = clean(profile[key] || (key === 'block' ? profile.taluka || profile.tehsil : '') || (key === 'village' ? profile.villageArea : ''));
    if (scope && !clean(value)) return false;
    if (scope && lower(scope) !== lower(value)) return false;
  }
  return true;
};

const legacyCaseQuery = (identifier) => ({
  collection: { $in: ['health_reports', 'mortality_reports'] },
  $or: [
    { 'data.caseId': clean(identifier) },
    { 'data.reportId': clean(identifier) },
  ],
});

const getLegacyRecord = async (caseDoc, session = null) => {
  if (!caseDoc) return null;
  let query;
  if (caseDoc.sourceRecordId) query = RoleRecord.findById(caseDoc.sourceRecordId);
  else query = RoleRecord.findOne(legacyCaseQuery(caseDoc.caseId));
  if (session) query = query.session(session);
  return query;
};

const resolveFarmForLegacy = async (legacy, session = null) => {
  const d = legacy?.data || {};
  const candidates = [d.farmId, d.farm?._recordId, d.farm?.id].filter(Boolean);
  let farm = null;
  for (const candidate of candidates) {
    if (!mongoose.isValidObjectId(candidate)) continue;
    let q = Farm.findOne({ _id: candidate, owner: legacy.owner });
    if (session) q = q.session(session);
    farm = await q;
    if (farm) break;
  }
  if (!farm) {
    let q = Farm.findOne({ owner: legacy.owner, status: 'active' }).sort({ createdAt: 1 });
    if (session) q = q.session(session);
    farm = await q;
  }
  return farm;
};

const legacyLocation = (legacy, farm = null) => {
  const d = legacy?.data || {};
  const geo = geoFrom(d.location || d.farm || d);
  const fallback = geoFrom(farm || {});
  return {
    state: geo.state || fallback.state,
    district: geo.district || fallback.district,
    block: geo.block || fallback.block,
    village: geo.village || fallback.village,
    point: geo.point || fallback.point,
  };
};

const timelineFromLegacy = (data = {}) => (Array.isArray(data.timeline) ? data.timeline : []).map((event, index) => ({
  eventId: clean(event.eventKey || event.eventId) || `legacy:${index}:${Date.now()}`,
  eventType: clean(event.eventType || event.stage || 'LEGACY_EVENT').toUpperCase().replace(/[^A-Z0-9_]+/g, '_'),
  stage: clean(event.stage || event.eventType || 'Legacy event'),
  status: clean(event.status),
  actorId: clean(event.actorId),
  actorRole: clean(event.actorRole),
  objectType: clean(event.objectType),
  objectId: clean(event.objectId),
  sampleId: clean(event.sampleId),
  details: clean(event.details),
  metadata: event.metadata && typeof event.metadata === 'object' ? event.metadata : {},
  occurredAt: event.date && !Number.isNaN(new Date(event.date).valueOf()) ? new Date(event.date) : new Date(),
}));

const createCanonicalCase = async ({
  caseId = '', owner, farm = null, farmId = '', animalIds = [], source = 'OTHER', sourceCollection = '', sourceRecordId = null,
  clientSubmissionId = '', status = 'REPORTED', priority = 'UNASSESSED', species = '', symptoms = [], mortalityCount = 0, location = {}, geography = {}, createdBy,
  createdByRole = '', assignedVeterinarian = null, assignedParaveterinary = null, evidenceIds = [], timeline = [], isDemo = false,
  demoRunId = '', session = null,
} = {}) => {
  if (!owner || !mongoose.isValidObjectId(owner)) throw Object.assign(new Error('Case owner is required.'), { statusCode: 400, code: 'CASE_OWNER_REQUIRED' });
  const officialId = isCanonicalCaseId(caseId) ? clean(caseId) : await generateCanonicalCaseId({ session });
  const geo = geoFrom(location || {});
  const directPoint = location?.type === 'Point' && Array.isArray(location?.coordinates) &&
    location.coordinates.length === 2 && location.coordinates.every((value) => Number.isFinite(Number(value)))
    ? { type: 'Point', coordinates: location.coordinates.map(Number) }
    : null;
  const normalizedGeography = {
    state: clean(geography.state || geo.state),
    district: clean(geography.district || geo.district),
    block: clean(geography.block || geography.taluka || geography.tehsil || geo.block),
    village: clean(geography.village || geography.villageArea || geo.village),
  };
  const doc = {
    caseId: officialId,
    owner,
    farm: farm?._id || (mongoose.isValidObjectId(farm) ? farm : null),
    farmId: clean(farmId || farm?._id),
    animalIds: [...new Set((animalIds || []).map(clean).filter(Boolean))],
    source,
    sourceCollection,
    sourceRecordId: mongoose.isValidObjectId(sourceRecordId) ? sourceRecordId : null,
    clientSubmissionId: clean(clientSubmissionId),
    status: normalizeCaseStatus(status, { strict: true }),
    priority: (() => {
      const value = clean(priority || 'UNASSESSED').toUpperCase();
      if (!['LOW', 'MEDIUM', 'HIGH', 'INCONCLUSIVE', 'UNASSESSED'].includes(value)) {
        throw Object.assign(new Error(`Invalid case priority: ${priority}.`), { statusCode: 400, code: 'INVALID_CASE_PRIORITY' });
      }
      return value;
    })(),
    species: clean(species),
    symptoms: normalizeSymptoms(symptoms),
    mortalityCount: Math.max(0, Number(mortalityCount) || 0),
    location: directPoint || geo.point || undefined,
    geography: normalizedGeography,
    createdBy: createdBy || owner,
    createdByRole: clean(createdByRole),
    assignedVeterinarian: mongoose.isValidObjectId(assignedVeterinarian) ? assignedVeterinarian : null,
    assignedParaveterinary: mongoose.isValidObjectId(assignedParaveterinary) ? assignedParaveterinary : null,
    evidenceIds: [...new Set((evidenceIds || []).map(clean).filter(Boolean))],
    timeline: timeline.length ? timeline : [{
      eventId: `case:${officialId}:created`,
      eventType: 'CASE_CREATED',
      stage: 'Case created',
      status: normalizeCaseStatus(status, { strict: true }),
      actor: createdBy || owner,
      actorId: String(createdBy || owner),
      actorRole: clean(createdByRole),
      objectType: 'Case',
      objectId: officialId,
      details: 'Canonical JeevRaksha case created.',
      occurredAt: new Date(),
      metadata: {},
    }],
    isDemo: Boolean(isDemo),
    demoRunId: clean(demoRunId),
  };
  const options = session ? { session } : {};
  try {
    const [created] = await Case.create([doc], options);
    return created;
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateQuery = clientSubmissionId
        ? { $or: [{ caseId: officialId }, { owner, clientSubmissionId: clean(clientSubmissionId) }] }
        : { caseId: officialId };
      let existingQuery = Case.findOne(duplicateQuery);
      if (session) existingQuery = existingQuery.session(session);
      const existing = await existingQuery;
      if (existing) return existing;
    }
    throw error;
  }
};

const ensureCaseFromLegacy = async (legacy, session = null) => {
  if (!legacy) return null;
  const d = legacy.data || {};
  const existingCanonical = clean(d.caseId || d.reportId);
  if (isCanonicalCaseId(existingCanonical)) {
    const existing = await Case.findOne({ caseId: existingCanonical }).session(session || null);
    if (existing) return existing;
  }

  const farm = await resolveFarmForLegacy(legacy, session);
  const loc = legacyLocation(legacy, farm);
  const officialId = isCanonicalCaseId(existingCanonical) ? existingCanonical : await generateCanonicalCaseId({ session });
  const animalIds = Array.isArray(d.selectedAnimalIds)
    ? d.selectedAnimalIds.map(String)
    : [d.animalId, d.selectedAnimalId, d.livestockId].map(clean).filter(Boolean);
  const source = legacy.collection === 'mortality_reports' ? 'MORTALITY' : 'HEALTH_REPORT';
  const assignedVet = [d.assignedVeterinarianId, d.assignedVetId, d.veterinarianId].find((id) => mongoose.isValidObjectId(id));
  const assignedPara = [d.assignedParaveterinaryId, d.assignedParavetId, d.paraveterinaryId].find((id) => mongoose.isValidObjectId(id));
  const evidenceIds = (d.evidenceFiles || d.evidence || []).map((e) => clean(e?.fileId || e?.id)).filter(Boolean);

  const caseDoc = await createCanonicalCase({
    caseId: officialId,
    owner: legacy.owner,
    farm,
    farmId: clean(d.farmId || farm?._id),
    animalIds,
    source,
    sourceCollection: legacy.collection,
    sourceRecordId: legacy._id,
    clientSubmissionId: clean(d.clientSubmissionId),
    status: normalizeCaseStatus(d.caseStatus || d.reviewStatus || d.status || 'REPORTED', { strict: false }),
    priority: ['LOW', 'MEDIUM', 'HIGH', 'INCONCLUSIVE', 'UNASSESSED'].includes(clean(d.priority).toUpperCase()) ? clean(d.priority).toUpperCase() : 'UNASSESSED',
    species: d.species || d.groupCategory || d.category,
    symptoms: d.symptoms || [],
    mortalityCount: source === 'MORTALITY' ? Number(d.numberOfDeaths || d.deathCount || 1) : 0,
    location: { ...loc, ...(loc.point ? { latitude: loc.point.coordinates[1], longitude: loc.point.coordinates[0] } : {}) },
    createdBy: legacy.owner,
    createdByRole: legacy.role,
    assignedVeterinarian: assignedVet,
    assignedParaveterinary: assignedPara,
    evidenceIds,
    timeline: timelineFromLegacy(d),
    isDemo: Boolean(d.isDemo),
    demoRunId: clean(d.demoRunId),
    session,
  });

  // Backfill the official Case ID into the legacy report. Keep the old report
  // reference under legacyReference for traceability, but never expose it as
  // the official Case ID again.
  const oldReference = clean(d.reportId || d.caseId);
  d.caseId = caseDoc.caseId;
  if (legacy.collection === 'mortality_reports') d.reportId = caseDoc.caseId;
  if (oldReference && oldReference !== caseDoc.caseId) d.legacyReference = oldReference;
  d.caseStatus = caseDoc.status;
  legacy.data = d;
  await legacy.save({ ...(session ? { session } : {}) });
  return caseDoc;
};

const findCaseRecord = async (caseId, session = null) => {
  const safe = clean(caseId);
  if (!safe) return null;
  let query = Case.findOne({ caseId: safe });
  if (session) query = query.session(session);
  let caseDoc = await query;
  if (caseDoc) return caseDoc;

  let legacyQuery = RoleRecord.findOne(legacyCaseQuery(safe));
  if (session) legacyQuery = legacyQuery.session(session);
  const legacy = await legacyQuery;
  if (!legacy) return null;
  return ensureCaseFromLegacy(legacy, session);
};

const getCaseLocation = async (record) => {
  if (!record) return { state: '', district: '', block: '', village: '', point: null };
  const point = record.location?.coordinates?.length === 2 ? { type: 'Point', coordinates: record.location.coordinates.map(Number) } : null;
  const geo = record.geography || {};
  if (point || geo.village || geo.district) return { state: clean(geo.state), district: clean(geo.district), block: clean(geo.block), village: clean(geo.village), point };
  if (record.farm) {
    const farm = await Farm.findById(record.farm).lean();
    if (farm) return geoFrom(farm);
  }
  const farm = await Farm.findOne({ owner: record.owner, status: 'active' }).sort({ createdAt: 1 }).lean();
  return geoFrom(farm || {});
};

const canAccessCase = async (user, record) => {
  if (!user || !record) return false;
  const role = canonicalRole(user.role);
  const userId = String(user._id);
  if (role === CANONICAL_ROLES.SYSTEM) return true;
  if (role === CANONICAL_ROLES.FARMER) return String(record.owner) === userId;
  if (role === CANONICAL_ROLES.VETERINARIAN) {
    if (record.assignedVeterinarian && String(record.assignedVeterinarian) === userId) return true;
    const farmer = await User.findById(record.owner).select('profile').lean();
    const ids = farmer?.profile?.assignedVeterinarianIds || farmer?.profile?.assignedVetIds || [];
    return ids.map(String).includes(userId);
  }
  if (role === CANONICAL_ROLES.PARAVETERINARY) {
    if (record.assignedParaveterinary && String(record.assignedParaveterinary) === userId) return true;
    const farmer = await User.findById(record.owner).select('profile').lean();
    const ids = farmer?.profile?.assignedParaveterinaryIds || farmer?.profile?.assignedParavetIds || farmer?.profile?.assignedParaVeterinaryIds || [];
    return ids.map(String).includes(userId);
  }
  if (role === CANONICAL_ROLES.LABORATORY) {
    return Boolean(await Sample.exists({ caseId: record.caseId, laboratory: user._id }));
  }
  if (role === CANONICAL_ROLES.GOVERNMENT) {
    const loc = await getCaseLocation(record);
    return sameJurisdiction(user.profile || {}, loc);
  }
  return false;
};

const serializeCase = async (record, { includeLegacy = true } = {}) => {
  if (!record) return null;
  const location = await getCaseLocation(record);
  const legacy = includeLegacy ? await getLegacyRecord(record) : null;
  const legacyData = legacy?.data || {};
  return {
    id: String(record._id),
    caseId: record.caseId,
    ownerId: String(record.owner),
    source: record.source,
    sourceCollection: record.sourceCollection,
    status: record.status,
    priority: record.priority,
    latestRiskId: record.latestRiskId,
    latestRiskScore: record.latestRiskScore,
    latestRiskConfidence: record.latestRiskConfidence,
    farmerId: String(record.owner),
    farmId: clean(record.farmId || record.farm),
    animalIds: record.animalIds || [],
    species: record.species,
    symptoms: record.symptoms || [],
    mortalityCount: record.mortalityCount || 0,
    location,
    assignedVeterinarianId: record.assignedVeterinarian ? String(record.assignedVeterinarian) : '',
    assignedParaveterinaryId: record.assignedParaveterinary ? String(record.assignedParaveterinary) : '',
    evidenceIds: record.evidenceIds || [],
    sampleIds: record.sampleIds || [],
    labResultIds: record.labResultIds || [],
    treatmentIds: record.treatmentIds || [],
    containmentZoneIds: record.containmentZoneIds || [],
    campaignIds: record.campaignIds || [],
    followUpIds: record.followUpIds || [],
    verification: record.verification || {},
    timeline: (record.timeline || []).map((event) => ({
      eventId: event.eventId,
      eventType: event.eventType,
      stage: event.stage,
      status: event.status,
      actorId: event.actorId || (event.actor ? String(event.actor) : ''),
      actorRole: event.actorRole,
      objectType: event.objectType,
      objectId: event.objectId,
      sampleId: event.sampleId,
      details: event.details,
      metadata: event.metadata || {},
      date: event.occurredAt,
      occurredAt: event.occurredAt,
    })),
    data: { ...legacyData, caseId: record.caseId, caseStatus: record.status },
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
};

const getCaseForUser = async (user, caseId) => {
  const record = await findCaseRecord(caseId);
  if (!record) return { record: null, item: null, allowed: false };
  const allowed = await canAccessCase(user, record);
  return { record, item: allowed ? await serializeCase(record) : null, allowed };
};

const INTERNAL_TRANSITION_AUTHORITIES = Object.freeze({
  RISK_ENGINE: 'RISK_ENGINE',
});

const allowedRoleTransition = (role, next, authority = '') => {
  // Internal automation is deliberately narrow: the risk engine may only move
  // a freshly reported case into TRIAGED. It cannot perform clinical or
  // government decisions on behalf of a human role.
  if (authority === INTERNAL_TRANSITION_AUTHORITIES.RISK_ENGINE) return next === 'TRIAGED';
  if (role === CANONICAL_ROLES.SYSTEM) return true;
  if (role === CANONICAL_ROLES.VETERINARIAN) return ['TRIAGED', 'ASSIGNED', 'FIELD_REVIEW', 'SAMPLE_REQUESTED', 'VERIFIED', 'TREATMENT', 'FOLLOW_UP', 'RECOVERED', 'CLOSED'].includes(next);
  if (role === CANONICAL_ROLES.PARAVETERINARY) return ['FIELD_REVIEW', 'SAMPLE_REQUESTED', 'SAMPLE_COLLECTED', 'FOLLOW_UP'].includes(next);
  if (role === CANONICAL_ROLES.LABORATORY) return ['LAB_PENDING', 'LAB_RESULT'].includes(next);
  if (role === CANONICAL_ROLES.GOVERNMENT) return ['ASSIGNED', 'CONTAINMENT', 'CLOSED'].includes(next);
  return false;
};

const mirrorCaseToLegacy = async (record, session = null) => {
  const legacy = await getLegacyRecord(record, session);
  if (!legacy) return;
  const d = legacy.data || {};
  d.caseId = record.caseId;
  if (legacy.collection === 'mortality_reports') d.reportId = record.caseId;
  d.caseStatus = record.status;
  d.assignedVeterinarianId = record.assignedVeterinarian ? String(record.assignedVeterinarian) : clean(d.assignedVeterinarianId);
  d.assignedParaveterinaryId = record.assignedParaveterinary ? String(record.assignedParaveterinary) : clean(d.assignedParaveterinaryId);
  d.timeline = (record.timeline || []).map((event) => ({
    stage: event.stage,
    date: event.occurredAt?.toISOString?.() || event.occurredAt,
    details: event.details,
    eventKey: event.eventId,
    caseId: record.caseId,
    sampleId: event.sampleId,
    actorId: event.actorId || (event.actor ? String(event.actor) : ''),
    actorRole: event.actorRole,
    metadata: event.metadata || {},
  }));
  legacy.data = d;
  await legacy.save({ ...(session ? { session } : {}) });
};

const appendCaseTimeline = async ({ caseId, actor, stage, details, eventKey, sampleId = '', metadata = {}, status = '', objectType = '', objectId = '', eventType = '' }) => {
  const record = await findCaseRecord(caseId);
  if (!record) throw Object.assign(new Error('Case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
  if (actor && !(await canAccessCase(actor, record))) throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });
  // Timeline helpers are intentionally incapable of mutating the Case status.
  // Every status change must go through transitionCase(). `status` here is only
  // the status snapshot to display alongside the event.
  const statusSnapshot = status ? normalizeCaseStatus(status) : record.status;
  const id = clean(eventKey) || randomId('EVT');
  const existingIndex = record.timeline.findIndex((event) => event.eventId === id);
  const event = {
    eventId: id,
    eventType: clean(eventType || stage || 'CASE_EVENT').toUpperCase().replace(/[^A-Z0-9_]+/g, '_'),
    stage: clean(stage || 'Case event'),
    status: statusSnapshot,
    actor: actor?._id || null,
    actorId: actor?._id ? String(actor._id) : '',
    actorRole: clean(actor?.role),
    objectType: clean(objectType),
    objectId: clean(objectId),
    sampleId: clean(sampleId),
    details: clean(details),
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
    occurredAt: new Date(),
  };
  if (existingIndex >= 0) record.timeline[existingIndex] = event;
  else record.timeline.push(event);
  await record.save();
  await mirrorCaseToLegacy(record);
  if (actor?._id) await writeAudit(actor, 'CASE_TIMELINE_UPDATED', { caseId, stage: event.stage, status: record.status, metadata, objectType, objectId }, 'JeevRaksha 2.0');
  return serializeCase(record);
};

const transitionCase = async ({
  caseId,
  actor,
  nextStatus,
  reason = '',
  metadata = {},
  authority = '',
  eventKey = '',
  eventType = 'STATUS_CHANGED',
  stage = '',
  objectType = 'Case',
  objectId = '',
  sampleId = '',
} = {}) => {
  const record = await findCaseRecord(caseId);
  if (!record) throw Object.assign(new Error('Case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
  if (!actor?._id) throw Object.assign(new Error('Authenticated actor is required for a case transition.'), { statusCode: 401, code: 'AUTHENTICATION_REQUIRED' });
  if (!(await canAccessCase(actor, record))) throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });
  const current = record.status;
  const next = normalizeCaseStatus(nextStatus, { strict: true });
  const role = canonicalRole(actor?.role);
  const internalAuthority = Object.values(INTERNAL_TRANSITION_AUTHORITIES).includes(authority) ? authority : '';
  if (!allowedRoleTransition(role, next, internalAuthority)) {
    throw Object.assign(new Error(`${clean(actor?.role) || 'This role'} cannot move a case to ${next}.`), { statusCode: 403, code: 'CASE_TRANSITION_FORBIDDEN' });
  }
  if (internalAuthority === INTERNAL_TRANSITION_AUTHORITIES.RISK_ENGINE && !(current === 'REPORTED' && next === 'TRIAGED')) {
    throw Object.assign(new Error('Risk-engine automation may only perform REPORTED → TRIAGED.'), { statusCode: 403, code: 'AUTOMATION_TRANSITION_FORBIDDEN' });
  }
  if (current !== next && !TRANSITIONS[current]?.has(next)) {
    throw Object.assign(new Error(`Invalid case transition from ${current} to ${next}.`), {
      statusCode: 409,
      code: 'INVALID_CASE_TRANSITION',
      details: { current, requested: next, allowed: [...(TRANSITIONS[current] || [])] },
    });
  }
  const previous = current;
  record.status = next;
  const id = clean(eventKey) || `case:${caseId}:state:${next}:${Date.now()}`;
  const transitionEvent = {
    eventId: id,
    eventType: clean(eventType || 'STATUS_CHANGED').toUpperCase().replace(/[^A-Z0-9_]+/g, '_'),
    stage: clean(stage || next.replace(/_/g, ' ')),
    status: next,
    actor: actor._id,
    actorId: String(actor._id),
    actorRole: actor.role,
    objectType: clean(objectType || 'Case'),
    objectId: clean(objectId || caseId),
    sampleId: clean(sampleId),
    details: clean(reason) || (previous === next ? `Case remains ${next}.` : `Case moved from ${previous} to ${next}.`),
    metadata: { previousStatus: previous, nextStatus: next, authority: internalAuthority || 'ROLE', ...metadata },
    occurredAt: new Date(),
  };
  const existingIndex = record.timeline.findIndex((event) => event.eventId === id);
  if (existingIndex >= 0) record.timeline[existingIndex] = transitionEvent;
  else record.timeline.push(transitionEvent);
  if (next === 'CLOSED') record.closedAt = new Date();
  await record.save();
  await mirrorCaseToLegacy(record);
  await writeAudit(actor, 'CASE_STATUS_CHANGED', {
    caseId, previousStatus: previous, nextStatus: next, reason,
    authority: internalAuthority || 'ROLE', objectType: transitionEvent.objectType, objectId: transitionEvent.objectId, sampleId: transitionEvent.sampleId,
  }, 'JeevRaksha 2.0');
  return serializeCase(record);
};

const assignedOwnerIdsFor = async (user, role) => {
  const id = String(user._id);
  const clauses = role === CANONICAL_ROLES.VETERINARIAN
    ? [{ 'profile.assignedVeterinarianIds': id }, { 'profile.assignedVetIds': id }]
    : [{ 'profile.assignedParaveterinaryIds': id }, { 'profile.assignedParavetIds': id }, { 'profile.assignedParaVeterinaryIds': id }];
  const farmers = await User.find({ role: { $in: ['Farmer', 'farmer'] }, status: 'active', $or: clauses }).select('_id').lean();
  return farmers.map((f) => f._id);
};

const listCasesForUser = async (user, {
  status = '', priority = '', source = '', species = '', caseId = '', from = '', to = '',
  page = 1, limit = 30, isDemo,
} = {}) => {
  const role = canonicalRole(user?.role);
  const query = {};
  if (status) query.status = normalizeCaseStatus(status);
  if (priority) {
    const p = clean(priority).toUpperCase();
    if (!['LOW', 'MEDIUM', 'HIGH', 'INCONCLUSIVE', 'UNASSESSED'].includes(p)) {
      throw Object.assign(new Error('Invalid case priority filter.'), { statusCode: 400, code: 'INVALID_CASE_PRIORITY' });
    }
    query.priority = p;
  }
  if (source) query.source = clean(source).toUpperCase();
  if (species) query.species = new RegExp(`^${String(species).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (caseId) query.caseId = clean(caseId);
  if (typeof isDemo === 'boolean') query.isDemo = isDemo;
  if (from || to) {
    query.createdAt = {};
    if (from) {
      const parsed = new Date(from);
      if (Number.isNaN(parsed.valueOf())) throw Object.assign(new Error('Invalid from date.'), { statusCode: 400, code: 'INVALID_DATE_FILTER' });
      query.createdAt.$gte = parsed;
    }
    if (to) {
      const parsed = new Date(to);
      if (Number.isNaN(parsed.valueOf())) throw Object.assign(new Error('Invalid to date.'), { statusCode: 400, code: 'INVALID_DATE_FILTER' });
      query.createdAt.$lte = parsed;
    }
  }

  if (role === CANONICAL_ROLES.FARMER) query.owner = user._id;
  else if (role === CANONICAL_ROLES.VETERINARIAN) {
    const ownerIds = await assignedOwnerIdsFor(user, role);
    query.$or = [{ assignedVeterinarian: user._id }, { owner: { $in: ownerIds } }];
  } else if (role === CANONICAL_ROLES.PARAVETERINARY) {
    const ownerIds = await assignedOwnerIdsFor(user, role);
    query.$or = [{ assignedParaveterinary: user._id }, { owner: { $in: ownerIds } }];
  } else if (role === CANONICAL_ROLES.LABORATORY) {
    const caseIds = await Sample.distinct('caseId', { laboratory: user._id });
    query.caseId = query.caseId || { $in: caseIds };
    if (typeof query.caseId === 'string' && !caseIds.includes(query.caseId)) return { items: [], page: 1, limit: Math.min(Math.max(Number(limit) || 30, 1), 100), total: 0, pages: 1 };
  } else if (role === CANONICAL_ROLES.GOVERNMENT) {
    const scope = user.profile || {};
    const escape = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (scope.state) query['geography.state'] = new RegExp(`^${escape(scope.state)}$`, 'i');
    if (scope.district) query['geography.district'] = new RegExp(`^${escape(scope.district)}$`, 'i');
    const block = scope.block || scope.taluka || scope.tehsil;
    if (block) query['geography.block'] = new RegExp(`^${escape(block)}$`, 'i');
    const village = scope.village || scope.villageArea;
    if (village) query['geography.village'] = new RegExp(`^${escape(village)}$`, 'i');
  } else if (role !== CANONICAL_ROLES.SYSTEM) {
    throw Object.assign(new Error('This role cannot list clinical cases.'), { statusCode: 403, code: 'CASE_LIST_FORBIDDEN' });
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const [docs, total] = await Promise.all([
    Case.find(query).sort({ updatedAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
    Case.countDocuments(query),
  ]);
  const items = await Promise.all(docs.map((doc) => serializeCase(doc, { includeLegacy: true })));
  return { items, page: safePage, limit: safeLimit, total, pages: Math.max(1, Math.ceil(total / safeLimit)) };
};

const assignCase = async ({ caseId, actor, veterinarianId = null, paraveterinaryId = null, reason = '' }) => {
  const record = await findCaseRecord(caseId);
  if (!record) throw Object.assign(new Error('Case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
  const role = canonicalRole(actor?.role);
  if (![CANONICAL_ROLES.VETERINARIAN, CANONICAL_ROLES.GOVERNMENT, CANONICAL_ROLES.SYSTEM].includes(role)) {
    throw Object.assign(new Error('You are not authorized to assign this case.'), { statusCode: 403, code: 'CASE_ASSIGNMENT_FORBIDDEN' });
  }
  if (role !== CANONICAL_ROLES.SYSTEM && !(await canAccessCase(actor, record))) {
    throw Object.assign(new Error('You are not authorized for this case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });
  }
  if (role === CANONICAL_ROLES.VETERINARIAN && veterinarianId !== null && String(veterinarianId) !== String(actor._id)) {
    throw Object.assign(new Error('A veterinarian may not reassign the veterinarian owner of a case.'), { statusCode: 403, code: 'CASE_ASSIGNMENT_FORBIDDEN' });
  }

  const validateAssignee = async (id, expectedRole, label) => {
    if (id === null || id === '') return null;
    if (!mongoose.isValidObjectId(id)) throw Object.assign(new Error(`Invalid ${label} ID.`), { statusCode: 400, code: 'INVALID_ASSIGNEE' });
    const user = await User.findById(id).select('_id role status profile').lean();
    if (!user || user.status !== 'active' || canonicalRole(user.role) !== expectedRole) {
      throw Object.assign(new Error(`${label} must reference an active user with the correct role.`), { statusCode: 400, code: 'INVALID_ASSIGNEE' });
    }
    const caseLoc = await getCaseLocation(record);
    const userProfile = user.profile || {};
    const userTaluka = clean(userProfile.taluka || userProfile.block || userProfile.tehsil || user.location?.taluka || user.location?.block || user.location?.tehsil);
    if (caseLoc.block && userTaluka && lower(caseLoc.block) !== lower(userTaluka)) {
      throw Object.assign(new Error(`${label} is located in taluka '${userTaluka}', which is outside the case taluka '${caseLoc.block}'. Cross-taluka assignment is prohibited.`), { statusCode: 403, code: 'TALUKA_MISMATCH' });
    }
    if ([CANONICAL_ROLES.GOVERNMENT].includes(role) && !sameJurisdiction(actor.profile || {}, caseLoc)) {
      throw Object.assign(new Error('Case is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
    }
    return user._id;
  };

  if (veterinarianId !== null) record.assignedVeterinarian = await validateAssignee(veterinarianId, CANONICAL_ROLES.VETERINARIAN, 'veterinarian');
  if (paraveterinaryId !== null) record.assignedParaveterinary = await validateAssignee(paraveterinaryId, CANONICAL_ROLES.PARAVETERINARY, 'para-veterinary worker');
  const shouldTransitionAssigned = record.status === 'REPORTED' || record.status === 'TRIAGED';
  record.timeline.push({
    eventId: `case:${caseId}:assignment:${Date.now()}`,
    eventType: 'ASSIGNMENT_CHANGED',
    stage: 'Case assignment',
    status: record.status,
    actor: actor._id,
    actorId: String(actor._id),
    actorRole: actor.role,
    objectType: 'Case',
    objectId: caseId,
    details: clean(reason) || 'Case assignment updated.',
    metadata: { veterinarianId: record.assignedVeterinarian ? String(record.assignedVeterinarian) : '', paraveterinaryId: record.assignedParaveterinary ? String(record.assignedParaveterinary) : '' },
    occurredAt: new Date(),
  });
  await record.save();
  await mirrorCaseToLegacy(record);
  if (shouldTransitionAssigned) {
    await transitionCase({
      caseId,
      actor,
      nextStatus: 'ASSIGNED',
      reason: clean(reason) || 'Case assignment activated.',
      eventKey: `case:${caseId}:assignment-status:${Date.now()}`,
      eventType: 'ASSIGNMENT_STATUS_CHANGED',
      stage: 'Case assigned',
      metadata: {
        veterinarianId: record.assignedVeterinarian ? String(record.assignedVeterinarian) : '',
        paraveterinaryId: record.assignedParaveterinary ? String(record.assignedParaveterinary) : '',
      },
    });
  }
  await writeAudit(actor, 'CASE_ASSIGNMENT_CHANGED', { caseId, veterinarianId: record.assignedVeterinarian, paraveterinaryId: record.assignedParaveterinary, reason }, 'JeevRaksha 2.0');
  const refreshed = await findCaseRecord(caseId);
  return serializeCase(refreshed);
};

module.exports = {
  CASE_STATUSES,
  TRANSITIONS,
  STATUS_ALIASES,
  normalizeCaseStatus,
  isCanonicalCaseId,
  createCanonicalCase,
  ensureCaseFromLegacy,
  findCaseRecord,
  serializeCase,
  getCaseLocation,
  canAccessCase,
  getCaseForUser,
  appendCaseTimeline,
  transitionCase,
  sameJurisdiction,
  INTERNAL_TRANSITION_AUTHORITIES,
  listCasesForUser,
  assignCase,
  getLegacyRecord,
  mirrorCaseToLegacy,
};
