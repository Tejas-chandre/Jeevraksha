const RoleRecord = require('../../models/RoleRecord');
const User = require('../../models/User');
const Animal = require('../../models/Animal');
const { randomId, clean } = require('./domainUtils');
const config = require('../../config/jeevraksha2');
const { createCanonicalHealthCase } = require('./captureService');
const { simulateTelemetry } = require('./telemetryService');
const { rebuildClusters } = require('./clusterService');

const STEPS = ['CASE_CREATED', 'TELEMETRY_DETERIORATION', 'RISK_UPDATED', 'CLUSTER_REBUILT', 'READY_FOR_HUMAN_LOOP'];

const startDemo = async ({ actor, farmerId, animalId }) => {
  if (!config.demoMode) throw Object.assign(new Error('Controlled demo mode is disabled. Set JEEVRAKSHA_DEMO_MODE=true explicitly.'), { statusCode: 403 });
  const farmer = await User.findOne({ _id: farmerId, role: { $in: ['Farmer', 'farmer'] }, status: 'active' });
  if (!farmer) throw Object.assign(new Error('Existing Farmer account not found.'), { statusCode: 404 });
  const animal = await Animal.findOne({ owner: farmer._id, $or: [{ animalId: clean(animalId) }, ...(require('mongoose').isValidObjectId(animalId) ? [{ _id: animalId }] : [])] });
  if (!animal) throw Object.assign(new Error('Existing animal not found for demo. Demo mode never fabricates production identities.'), { statusCode: 404 });
  const runId = randomId('DEMO');
  const capture = await createCanonicalHealthCase({ farmer, actor, payload: { animalId: animal.animalId, species: animal.species, symptoms: ['fever', 'reduced movement', 'abnormal behavior'], reportedIssue: 'Controlled JeevRaksha 2.0 outbreak drill' }, sourceChannel: 'DEMO_SIMULATOR', clientSubmissionId: `${runId}:case`, isDemo: true, demoRunId: runId });
  const run = await RoleRecord.create({ owner: actor._id, role: actor.role, collection: 'demo_runs', data: { runId, caseId: capture.caseId, farmerId: String(farmer._id), animalId: animal.animalId, status: 'RUNNING', step: 1, completedSteps: ['CASE_CREATED'], createdAt: new Date().toISOString(), note: 'All demo records are explicitly tagged isDemo/demoRunId.' } });
  return run.data;
};

const advanceDemo = async ({ actor, runId }) => {
  const rec = await RoleRecord.findOne({ owner: actor._id, collection: 'demo_runs', 'data.runId': clean(runId) });
  if (!rec) throw Object.assign(new Error('Demo run not found.'), { statusCode: 404 });
  const d = rec.data || {};
  if (d.status !== 'RUNNING') throw Object.assign(new Error(`Demo run is ${d.status}.`), { statusCode: 409 });
  let output = {};
  if (d.step === 1) {
    output.telemetry = await simulateTelemetry({ ownerId: d.farmerId, actor, animalId: d.animalId, caseId: d.caseId, scenario: 'DETERIORATING', points: 8, demoRunId: d.runId });
    d.completedSteps.push('TELEMETRY_DETERIORATION'); d.step = 2;
  } else if (d.step === 2) {
    output.telemetry = await simulateTelemetry({ ownerId: d.farmerId, actor, animalId: d.animalId, caseId: d.caseId, scenario: 'HIGH_RISK', points: 4, demoRunId: d.runId });
    d.completedSteps.push('RISK_UPDATED'); d.step = 3;
  } else if (d.step === 3) {
    output.clusters = await rebuildClusters({ isDemo: true, demoRunId: d.runId }); d.completedSteps.push('CLUSTER_REBUILT'); d.step = 4;
  } else {
    d.completedSteps.push('READY_FOR_HUMAN_LOOP'); d.status = 'PAUSED'; d.step = 5; output.message = 'Automated drill reached the human verification/lab boundary. Continue through real role workflows or resume after verification.';
  }
  d.updatedAt = new Date().toISOString(); rec.data = d; await rec.save();
  return { run: d, output };
};

const setDemoState = async ({ actor, runId, status }) => {
  const allowed = ['RUNNING', 'PAUSED', 'RESET'];
  const next = clean(status).toUpperCase();
  if (!allowed.includes(next)) throw Object.assign(new Error('status must be RUNNING, PAUSED or RESET.'), { statusCode: 400 });
  const rec = await RoleRecord.findOne({ owner: actor._id, collection: 'demo_runs', 'data.runId': clean(runId) });
  if (!rec) throw Object.assign(new Error('Demo run not found.'), { statusCode: 404 });
  if (next === 'RESET') {
    rec.data = { ...(rec.data || {}), status: 'RESET', resetAt: new Date().toISOString(), note: 'Reset marks the demo run inactive; tagged demo records remain auditable and isolated rather than being silently deleted.' };
  } else rec.data = { ...(rec.data || {}), status: next, updatedAt: new Date().toISOString() };
  await rec.save(); return rec.data;
};

module.exports = { STEPS, startDemo, advanceDemo, setDemoState };
