const Telemetry = require('../../models/Telemetry');
const TelemetrySession = require('../../models/TelemetrySession');
const { createHealthEvent } = require('./healthEventService');
const { computeAllBaselines } = require('./baselineService');
const { evaluateRisk } = require('./riskService');
const { clean, isFiniteNumber, randomId, clamp } = require('./domainUtils');
const { resolveAnimal, registerDevice } = require('./animalResolver');

const RANGES = Object.freeze({
  temperature: [30, 45], heartRate: [10, 400], movement: [0, 100], activity: [0, 100], rumination: [0, 100], feeding: [0, 100],
  environmentalTemperature: [-20, 60], humidity: [0, 100], battery: [0, 100],
});

const validateNumericRanges = (payload) => {
  const errors = [];
  for (const [field, [min, max]] of Object.entries(RANGES)) {
    if (payload[field] == null || payload[field] === '') continue;
    if (!isFiniteNumber(payload[field])) errors.push(`${field} must be numeric.`);
    else if (Number(payload[field]) < min || Number(payload[field]) > max) errors.push(`${field} is outside the accepted ingestion range (${min}-${max}).`);
  }
  return errors;
};

const ingestTelemetry = async ({ ownerId, actor = null, payload = {}, source = 'IOT', isDemo = false, demoRunId = '', evaluate = true }) => {
  const deviceId = clean(payload.deviceId);
  const animalCandidate = clean(payload.animalId);
  if (!deviceId || !animalCandidate) throw Object.assign(new Error('deviceId and animalId are required.'), { statusCode: 400 });
  const timestamp = new Date(payload.timestamp || Date.now());
  if (Number.isNaN(timestamp.valueOf())) throw Object.assign(new Error('Invalid telemetry timestamp.'), { statusCode: 400 });
  if (timestamp.getTime() > Date.now() + 5 * 60 * 1000) throw Object.assign(new Error('Telemetry timestamp cannot be materially in the future.'), { statusCode: 400 });
  const rangeErrors = validateNumericRanges(payload);
  if (rangeErrors.length) throw Object.assign(new Error(rangeErrors.join(' ')), { statusCode: 422, details: rangeErrors });

  const animal = await resolveAnimal(ownerId, animalCandidate);
  if (!animal) throw Object.assign(new Error('Animal not found for telemetry ingestion.'), { statusCode: 404 });
  const registered = Array.isArray(animal.deviceIds) ? animal.deviceIds : [];
  const sourceMode = clean(source || 'IOT').toUpperCase();
  const activeSession = await TelemetrySession.findOne({
    owner: ownerId,
    animalId: animal.animalId,
    deviceId,
    status: 'ACTIVE',
  }).sort({ startedAt: -1 });

  // A live monitoring session is the temporary, animal-specific link between
  // a reusable sensor and an animal. It replaces the need for a permanent
  // device-to-animal registration during active monitoring.
  if (activeSession) {
    activeSession.lastSeenAt = timestamp;
    await activeSession.save();
  } else if (registered.length && !registered.includes(deviceId)) {
    throw Object.assign(new Error('Device is not associated with this animal.'), { statusCode: 403, code: 'DEVICE_NOT_ASSOCIATED' });
  } else if (!registered.length && sourceMode === 'SIMULATOR') {
    await registerDevice(animal, deviceId);
  } else if (!registered.length) {
    throw Object.assign(new Error('Start an active monitoring session before sending telemetry from a reusable device.'), { statusCode: 403, code: 'MONITORING_SESSION_REQUIRED' });
  }

  const clientSubmissionId = clean(payload.clientSubmissionId || `${deviceId}:${timestamp.toISOString()}`);
  const existing = await Telemetry.findOne({ owner: ownerId, clientSubmissionId }).lean();
  if (existing) return { telemetry: existing, duplicate: true, baselines: null, risk: null };
  const doc = await Telemetry.create({
    owner: ownerId, animal: animal.source === 'Animal' ? animal._id : null, animalId: animal.animalId, deviceId, timestamp,
    temperature: payload.temperature ?? null, heartRate: payload.heartRate ?? null,
    movement: payload.movement ?? null, activity: payload.activity ?? payload.movement ?? null,
    rumination: payload.rumination ?? null, feeding: payload.feeding ?? null,
    environmentalTemperature: payload.environmentalTemperature ?? null, humidity: payload.humidity ?? null,
    battery: payload.battery ?? null, deviceStatus: clean(payload.deviceStatus || 'OK'),
    clientSubmissionId, source: sourceMode, isDemo: sourceMode === 'SIMULATOR' ? true : Boolean(isDemo), demoRunId,
  });
  const baselines = await computeAllBaselines({ ownerId, animalId: animal.animalId, isDemo });
  await createHealthEvent({
    ownerId, actor, caseId: clean(payload.caseId), animalId: animal.animalId, eventType: 'TELEMETRY', sourceChannel: clean(source || 'IOT'),
    payload: { telemetryId: String(doc._id), deviceId, signals: Object.fromEntries(Object.keys(RANGES).filter((k) => payload[k] != null).map((k) => [k, payload[k]])) },
    clientSubmissionId: `he:${clientSubmissionId}`, eventAt: timestamp, isDemo, demoRunId,
  });
  let risk = null;
  if (evaluate && clean(payload.caseId)) {
    try { risk = await evaluateRisk({ caseId: clean(payload.caseId), ownerId, animalId: animal.animalId, trigger: 'TELEMETRY', actor, isDemo, demoRunId }); } catch (_) { /* telemetry remains valid */ }
  }
  return { telemetry: doc.toObject(), duplicate: false, baselines, risk };
};



const startMonitoringSession = async ({ ownerId, animalId, deviceId, deviceName = '', transport = 'BLUETOOTH', source = 'SIMULATOR' }) => {
  const safeDeviceId = clean(deviceId);
  const animal = await resolveAnimal(ownerId, animalId);
  if (!animal) throw Object.assign(new Error('Animal not found.'), { statusCode: 404, code: 'ANIMAL_NOT_FOUND' });
  if (!safeDeviceId) throw Object.assign(new Error('A sensor/device must be selected.'), { statusCode: 400, code: 'DEVICE_REQUIRED' });
  const safeTransport = clean(transport).toUpperCase() === 'WIFI' ? 'WIFI' : 'BLUETOOTH';
  const safeSource = clean(source).toUpperCase() === 'PHYSICAL' ? 'PHYSICAL' : 'SIMULATOR';

  await TelemetrySession.updateMany(
    { owner: ownerId, animalId: animal.animalId, status: 'ACTIVE' },
    { $set: { status: 'STOPPED', endedAt: new Date() } }
  );

  const session = await TelemetrySession.create({
    owner: ownerId,
    animalId: animal.animalId,
    deviceId: safeDeviceId,
    deviceName: clean(deviceName) || safeDeviceId,
    transport: safeTransport,
    source: safeSource,
    status: 'ACTIVE',
    startedAt: new Date(),
  });
  return session.toObject();
};

const stopMonitoringSession = async ({ ownerId, sessionId }) => {
  if (!sessionId || !require('mongoose').isValidObjectId(sessionId)) throw Object.assign(new Error('A valid monitoring session is required.'), { statusCode: 400, code: 'INVALID_SESSION_ID' });
  const session = await TelemetrySession.findOne({ _id: sessionId, owner: ownerId });
  if (!session) throw Object.assign(new Error('Monitoring session not found.'), { statusCode: 404, code: 'SESSION_NOT_FOUND' });
  if (session.status === 'ACTIVE') {
    session.status = 'STOPPED';
    session.endedAt = new Date();
    await session.save();
  }
  return session.toObject();
};

const getActiveMonitoringSession = async ({ ownerId, animalId }) => {
  const animal = await resolveAnimal(ownerId, animalId);
  if (!animal) throw Object.assign(new Error('Animal not found.'), { statusCode: 404, code: 'ANIMAL_NOT_FOUND' });
  return TelemetrySession.findOne({ owner: ownerId, animalId: animal.animalId, status: 'ACTIVE' }).sort({ startedAt: -1 }).lean();
};

const associateDevice = async ({ ownerId, actor, animalId, deviceId }) => {
  const safeDeviceId = clean(deviceId);
  if (!safeDeviceId || safeDeviceId.length > 120) throw Object.assign(new Error('A valid deviceId is required.'), { statusCode: 400, code: 'INVALID_DEVICE_ID' });
  const animal = await resolveAnimal(ownerId, animalId);
  if (!animal) throw Object.assign(new Error('Animal not found.'), { statusCode: 404, code: 'ANIMAL_NOT_FOUND' });
  if (!(animal.deviceIds || []).includes(safeDeviceId)) await registerDevice(animal, safeDeviceId);
  return { animalId: animal.animalId, deviceId: safeDeviceId, associated: true, associatedBy: actor?._id ? String(actor._id) : '' };
};

const scenarioValue = (base, scenario, index, count, signal) => {
  const progress = count <= 1 ? 1 : index / (count - 1);
  const direction = ['movement', 'activity', 'rumination', 'feeding'].includes(signal) ? -1 : 1;
  let delta = 0;
  if (scenario === 'DETERIORATING') delta = direction * progress;
  if (scenario === 'HIGH_RISK') delta = direction * (0.7 + progress * 0.3);
  if (scenario === 'RECOVERY') delta = direction * (1 - progress);
  const scale = signal === 'temperature' ? 1.8 : signal === 'heartRate' ? 35 : 35;
  const noise = signal === 'temperature' ? (Math.random() - 0.5) * 0.15 : (Math.random() - 0.5) * 4;
  return Number((base + delta * scale + noise).toFixed(signal === 'temperature' ? 2 : 1));
};

const simulateTelemetry = async ({ ownerId, actor, animalId, caseId = '', scenario = 'NORMAL', points = 12, intervalMinutes = 30, demoRunId = '' }) => {
  const allowed = ['NORMAL', 'DETERIORATING', 'HIGH_RISK', 'RECOVERY'];
  const mode = clean(scenario).toUpperCase();
  if (!allowed.includes(mode)) throw Object.assign(new Error(`scenario must be one of ${allowed.join(', ')}.`), { statusCode: 400 });
  const animal = await resolveAnimal(ownerId, animalId);
  if (!animal) throw Object.assign(new Error('Animal not found.'), { statusCode: 404 });
  const runId = clean(demoRunId || randomId('DEMO-TEL'));
  const deviceId = `SIM-${animal.animalId}`;
  if (!(animal.deviceIds || []).includes(deviceId)) await registerDevice(animal, deviceId);
  const speciesDefaults = require('./baselineService').DEFAULTS[animal.species] || require('./baselineService').DEFAULTS.Livestock;
  const count = clamp(Number(points) || 12, 1, 96);
  const results = [];
  const start = Date.now() - (count - 1) * Number(intervalMinutes || 30) * 60000;
  for (let i = 0; i < count; i += 1) {
    const payload = { deviceId, animalId: animal.animalId, caseId, timestamp: new Date(start + i * Number(intervalMinutes || 30) * 60000).toISOString(),
      temperature: scenarioValue(speciesDefaults.temperature, mode, i, count, 'temperature'),
      heartRate: scenarioValue(speciesDefaults.heartRate, mode, i, count, 'heartRate'),
      movement: clamp(scenarioValue(speciesDefaults.movement, mode, i, count, 'movement'), 0, 100),
      rumination: speciesDefaults.rumination == null ? null : clamp(scenarioValue(speciesDefaults.rumination, mode, i, count, 'rumination'), 0, 100),
      environmentalTemperature: 29 + Math.sin(i / 3) * 2, humidity: 65 + Math.sin(i / 4) * 8, battery: Math.max(20, 100 - i * 0.4),
      clientSubmissionId: `${runId}:${i}` };
    results.push(await ingestTelemetry({ ownerId, actor, payload, source: 'SIMULATOR', isDemo: true, demoRunId: runId, evaluate: i === count - 1 }));
  }
  return { mode: 'SIMULATED', scenario: mode, demoRunId: runId, pointCount: results.length, last: results[results.length - 1], points: results.map((r) => r.telemetry) };
};

const clearTelemetryData = async ({ ownerId, animalId }) => {
  const animal = await resolveAnimal(ownerId, animalId);
  if (!animal) throw Object.assign(new Error('Animal not found.'), { statusCode: 404, code: 'ANIMAL_NOT_FOUND' });
  const result = await Telemetry.deleteMany({ owner: ownerId, animalId: animal.animalId });
  return { animalId: animal.animalId, deletedCount: result.deletedCount || 0 };
};

const listTelemetry = async ({ ownerId, animalId, from, to, limit = 500, isDemo }) => {
  const query = { owner: ownerId, animalId: clean(animalId) };
  if (from || to) query.timestamp = { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) };
  if (typeof isDemo === 'boolean') query.isDemo = isDemo;
  return Telemetry.find(query).sort({ timestamp: -1 }).limit(Math.min(Number(limit) || 500, 2000)).lean();
};

module.exports = { RANGES, validateNumericRanges, ingestTelemetry, associateDevice, startMonitoringSession, stopMonitoringSession, getActiveMonitoringSession, simulateTelemetry, listTelemetry, clearTelemetryData, resolveAnimal };
