const SyncEvent = require('../../models/SyncEvent');
const { hashObject, clean } = require('./domainUtils');
const { createHealthEvent } = require('./healthEventService');
const { createCanonicalHealthCase } = require('./captureService');

const processSyncEvent = async ({ user, clientSubmissionId, eventType, payload = {}, localTimestamp = null, gps = null }) => {
  const submissionId = clean(clientSubmissionId);
  if (!submissionId || !clean(eventType)) throw Object.assign(new Error('clientSubmissionId and eventType are required.'), { statusCode: 400 });
  const requestHash = hashObject({ eventType, payload });
  let sync = await SyncEvent.findOne({ user: user._id, clientSubmissionId: submissionId });
  if (sync) {
    if (sync.requestHash && sync.requestHash !== requestHash) throw Object.assign(new Error('clientSubmissionId was already used with different content.'), { statusCode: 409 });
    return { duplicate: true, sync: sync.toObject(), response: sync.responseSnapshot };
  }
  sync = await SyncEvent.create({ user: user._id, clientSubmissionId: submissionId, eventType: clean(eventType).toUpperCase(), endpoint: '/api/v2/sync/events', status: 'SYNCING', requestHash, attempts: 1, localTimestamp: localTimestamp ? new Date(localTimestamp) : null, gps: gps || null });
  try {
    let response;
    const type = clean(eventType).toUpperCase();
    if (type === 'HEALTH_REPORT') {
      const result = await createCanonicalHealthCase({ farmer: user, actor: user, payload: { ...payload, animalId: payload.animalId || payload.selectedAnimalIds?.[0] }, sourceChannel: 'OFFLINE_SYNC', clientSubmissionId: submissionId, isDemo: Boolean(payload.isDemo), demoRunId: payload.demoRunId });
      response = { caseId: result.caseId, duplicate: result.duplicate, risk: result.risk || null };
      sync.canonicalType = 'Case';
      sync.canonicalId = result.caseId;
    } else if (['HEALTH_EVENT', 'FIELD_OBSERVATION', 'OFFLINE_REPORT'].includes(type)) {
      const result = await createHealthEvent({ ownerId: payload.ownerId || user._id, actor: user, caseId: payload.caseId, animalId: payload.animalId, farmId: payload.farmId, eventType: payload.eventType || type, sourceChannel: 'OFFLINE_SYNC', symptoms: payload.symptoms, severity: payload.severity, payload, location: gps || payload.location, clientSubmissionId: submissionId, eventAt: localTimestamp || payload.eventAt || new Date(), isDemo: Boolean(payload.isDemo), demoRunId: payload.demoRunId });
      response = result.event;
      sync.canonicalType = 'HealthEvent';
      sync.canonicalId = result.event.eventId || String(result.event._id);
    } else {
      throw Object.assign(new Error(`Unsupported sync eventType: ${type}. Use HEALTH_REPORT/HEALTH_EVENT/FIELD_OBSERVATION/OFFLINE_REPORT.`), { statusCode: 400 });
    }
    sync.status = 'SYNCED'; sync.responseSnapshot = response; sync.syncedAt = new Date(); sync.lastError = '';
    await sync.save();
    return { duplicate: false, sync: sync.toObject(), response };
  } catch (error) {
    sync.status = 'FAILED'; sync.lastError = error.message; await sync.save();
    throw error;
  }
};

module.exports = { processSyncEvent };
