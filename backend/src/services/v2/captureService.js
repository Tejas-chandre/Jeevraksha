const mongoose = require('mongoose');
const RoleRecord = require('../../models/RoleRecord');
const Case = require('../../models/Case');
const Farm = require('../../models/Farm');
const { generateCanonicalCaseId, appendTimelineEvent, writeAudit } = require('../integrationService');
const { createCanonicalCase, serializeCase } = require('./caseService');
const { createHealthEvent } = require('./healthEventService');
const { evaluateRisk } = require('./riskService');
const { resolveAnimal } = require('./animalResolver');
const { clean, normalizeSymptoms, geoFrom } = require('./domainUtils');

const sourceForChannel = (channel) => {
  const normalized = clean(channel).toUpperCase();
  if (normalized.includes('IVR')) return 'IVR';
  if (normalized.includes('WHATSAPP')) return 'WHATSAPP';
  if (normalized.includes('SENSOR') || normalized.includes('IOT')) return 'SENSOR';
  return 'HEALTH_REPORT';
};

/**
 * Common health-capture pipeline used by assisted channels.  It deliberately
 * creates the same first-class Case used by the web workflow; RoleRecord is a
 * compatibility projection only, not a second case store.
 */
const createCanonicalHealthCase = async ({
  farmer,
  actor = null,
  payload = {},
  sourceChannel = 'WEB',
  clientSubmissionId = '',
  isDemo = false,
  demoRunId = '',
}) => {
  if (!farmer?._id) throw Object.assign(new Error('Farmer identity is required.'), { statusCode: 400, code: 'FARMER_REQUIRED' });
  const idempotencyKey = clean(clientSubmissionId);

  if (idempotencyKey) {
    const existingCase = await Case.findOne({ owner: farmer._id, clientSubmissionId: idempotencyKey });
    if (existingCase) {
      const existingRecord = existingCase.sourceRecordId ? await RoleRecord.findById(existingCase.sourceRecordId).lean() : null;
      return { caseId: existingCase.caseId, case: await serializeCase(existingCase), record: existingRecord, duplicate: true, risk: null };
    }
    const duplicateLegacy = await RoleRecord.findOne({ owner: farmer._id, collection: 'health_reports', 'data.clientSubmissionId': idempotencyKey }).lean();
    if (duplicateLegacy?.data?.caseId) return { caseId: duplicateLegacy.data.caseId, record: duplicateLegacy, duplicate: true, risk: null };
  }

  const animalCandidate = clean(payload.animalId || payload.livestockId);
  const animal = animalCandidate ? await resolveAnimal(farmer._id, animalCandidate) : null;
  if (animalCandidate && !animal) throw Object.assign(new Error('The selected animal does not belong to this farmer.'), { statusCode: 404, code: 'ANIMAL_NOT_FOUND' });

  const farm = animal?.farm
    ? await Farm.findOne({ _id: animal.farm, owner: farmer._id }).lean()
    : await Farm.findOne({ owner: farmer._id, status: 'active' }).sort({ createdAt: 1 }).lean();
  const caseId = await generateCanonicalCaseId();
  const symptoms = normalizeSymptoms(payload.symptoms || payload.visibleSymptoms || []);
  const geo = geoFrom({ ...(farm || {}), ...(payload.location || {}) });
  const now = new Date();
  const data = {
    ...payload,
    caseId,
    id: caseId,
    farmerId: String(farmer._id),
    farmerName: clean(farmer.fullName),
    farmId: clean(farm?._id),
    animalId: clean(animal?.animalId || animalCandidate),
    animalRecordId: clean(animal?._id),
    species: clean(payload.species || animal?.species),
    symptoms,
    sourceChannel: clean(sourceChannel).toUpperCase(),
    caseStatus: 'REPORTED',
    status: 'Reported',
    clientSubmissionId: idempotencyKey,
    isDemo: Boolean(isDemo),
    demoRunId: clean(demoRunId),
    location: {
      state: geo.state, district: geo.district, block: geo.block, village: geo.village,
      ...(geo.point ? { latitude: geo.point.coordinates[1], longitude: geo.point.coordinates[0] } : {}),
    },
    timeline: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  appendTimelineEvent(data, {
    stage: 'Reported', eventKey: `case:${caseId}:reported`, caseId,
    actorId: String(actor?._id || farmer._id), actorRole: actor?.role || farmer.role,
    details: `Health issue captured through ${data.sourceChannel}.`, date: now.toISOString(),
  });

  const session = await mongoose.startSession();
  let record;
  let caseDoc;
  try {
    await session.withTransaction(async () => {
      const [createdRecord] = await RoleRecord.create([{
        owner: farmer._id, role: farmer.role, collection: 'health_reports', data,
      }], { session });
      record = createdRecord;
      caseDoc = await createCanonicalCase({
        caseId,
        owner: farmer._id,
        farm: farm?._id || null,
        farmId: clean(farm?.farmId || farm?._id),
        animalIds: data.animalId ? [data.animalId] : [],
        source: sourceForChannel(sourceChannel),
        sourceCollection: 'health_reports',
        sourceRecordId: createdRecord._id,
        clientSubmissionId: idempotencyKey,
        status: 'REPORTED',
        priority: 'UNASSESSED',
        species: data.species,
        symptoms,
        location: geo.point || undefined,
        geography: { state: geo.state, district: geo.district, block: geo.block, village: geo.village },
        createdBy: actor?._id || farmer._id,
        createdByRole: actor?.role || farmer.role,
        timeline: [{
          eventId: `case:${caseId}:reported`, eventType: 'CASE_REPORTED', stage: 'Reported', status: 'REPORTED',
          actor: actor?._id || farmer._id, actorId: String(actor?._id || farmer._id), actorRole: actor?.role || farmer.role,
          objectType: 'Case', objectId: caseId, details: `Health issue captured through ${data.sourceChannel}.`, occurredAt: now,
        }],
        isDemo: Boolean(isDemo), demoRunId: clean(demoRunId), session,
      });
    });
  } finally {
    await session.endSession();
  }

  await createHealthEvent({
    ownerId: farmer._id, actor: actor || farmer, caseId, animalId: data.animalId, farmId: data.farmId,
    eventType: 'HEALTH_REPORT', sourceChannel: data.sourceChannel, symptoms, severity: payload.severity,
    payload: { reportedIssue: payload.reportedIssue || payload.issue || '', affectedCount: payload.affectedCount || 1 },
    location: data.location, clientSubmissionId: idempotencyKey ? `event:${idempotencyKey}` : '', isDemo, demoRunId,
  });
  await writeAudit(actor || farmer, 'CASE_CREATED', { caseId, sourceChannel: data.sourceChannel, animalId: data.animalId }, 'JeevRaksha 2.0');

  let risk = null;
  try {
    risk = await evaluateRisk({ caseId, ownerId: farmer._id, animalId: data.animalId, symptoms, trigger: data.sourceChannel, actor: actor || farmer, isDemo, demoRunId });
  } catch (error) {
    risk = { priority: 'INCONCLUSIVE', confidenceState: 'INCONCLUSIVE', message: 'Risk enrichment unavailable; veterinary review is still required.' };
  }
  return { caseId, case: await serializeCase(caseDoc), record: record?.toObject?.() || record, duplicate: false, risk };
};

module.exports = { createCanonicalHealthCase, sourceForChannel };
