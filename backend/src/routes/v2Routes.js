const express = require('express');
const mongoose = require('mongoose');
const { requireAuth } = require('../middleware/authMiddleware');
const { requirePermission, canonicalRole, CANONICAL_ROLES } = require('../services/v2/permissionService');
const caseService = require('../services/v2/caseService');
const fingerprintService = require('../services/v2/fingerprintService');
const baselineService = require('../services/v2/baselineService');
const telemetryService = require('../services/v2/telemetryService');
const riskService = require('../services/v2/riskService');
const verificationService = require('../services/v2/verificationService');
const diseaseService = require('../services/v2/diseaseKnowledgeService');
const modelAdapter = require('../services/v2/modelAdapterService');
const clusterService = require('../services/v2/clusterService');
const exposureService = require('../services/v2/exposureService');
const regionalRiskService = require('../services/v2/regionalRiskService');
const gisService = require('../services/v2/gisService');
const earlyWarningService = require('../services/v2/earlyWarningService');
const weatherService = require('../services/v2/weatherService');
const alertService = require('../services/v2/alertService');
const sampleService = require('../services/v2/sampleService');
const responseService = require('../services/v2/responseService');
const syncService = require('../services/v2/syncService');
const channelService = require('../services/v2/channelService');
const advisoryService = require('../services/v2/advisoryService');
const milkService = require('../services/v2/milkSurveillanceService');
const foodSafetyService = require('../services/v2/foodSafetyService');
const platformService = require('../services/v2/platformService');
const treatmentService = require('../services/v2/treatmentService');
const Evidence = require('../models/Evidence');
const demoService = require('../services/v2/demoService');
const HealthEvent = require('../models/HealthEvent');
const RiskResult = require('../models/RiskResult');

const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const ok = (res, data, message = '') => res.status(200).json({ success: true, ...(message ? { message } : {}), data });
const created = (res, data, message = '') => res.status(201).json({ success: true, ...(message ? { message } : {}), data });
const boolQuery = (value) => value === undefined ? undefined : ['1', 'true', 'yes'].includes(String(value).toLowerCase());

const scopedGeography = (user, requested = {}) => {
  const role = canonicalRole(user?.role);
  const cleanValue = (value) => String(value || '').trim();
  const wanted = {
    state: cleanValue(requested.state), district: cleanValue(requested.district),
    block: cleanValue(requested.block || requested.taluka || requested.tehsil), village: cleanValue(requested.village || requested.villageArea),
  };
  if (role === CANONICAL_ROLES.SYSTEM) return wanted;
  if (role !== CANONICAL_ROLES.GOVERNMENT) return wanted;
  const profile = user.profile || {};
  const scope = {
    state: cleanValue(profile.state), district: cleanValue(profile.district),
    block: cleanValue(profile.block || profile.taluka || profile.tehsil), village: cleanValue(profile.village || profile.villageArea),
  };
  for (const key of ['state', 'district', 'block', 'village']) {
    if (scope[key] && wanted[key] && scope[key].toLowerCase() !== wanted[key].toLowerCase()) {
      throw Object.assign(new Error(`Requested ${key} is outside your jurisdiction.`), { statusCode: 403, code: 'JURISDICTION_DENIED' });
    }
  }
  return Object.fromEntries(Object.entries({ ...wanted, ...Object.fromEntries(Object.entries(scope).filter(([, value]) => value)) }).filter(([, value]) => value));
};

router.get('/status/public', (req, res) => ok(res, { service: 'JeevRaksha 2.0', architecture: 'connected-domain-services', adapters: platformService.integrationReadiness() }));

// All domain data below this line is authenticated.
router.use(requireAuth);

router.get('/cases', asyncRoute(async (req, res) => ok(res, await caseService.listCasesForUser(req.user, {
  status: req.query.status,
  priority: req.query.priority,
  species: req.query.species,
  caseId: req.query.caseId,
  source: req.query.source,
  from: req.query.from,
  to: req.query.to,
  page: req.query.page,
  limit: req.query.limit,
  isDemo: boolQuery(req.query.isDemo),
}))));

router.get('/cases/:caseId', asyncRoute(async (req, res) => {
  const found = await caseService.getCaseForUser(req.user, req.params.caseId);
  if (!found.record) return res.status(404).json({ success: false, message: 'Case not found.' });
  if (!found.allowed) return res.status(403).json({ success: false, message: 'You are not authorized for this case.' });
  return ok(res, found.item);
}));

router.patch('/cases/:caseId/status', asyncRoute(async (req, res) => ok(res, await caseService.transitionCase({ caseId: req.params.caseId, actor: req.user, nextStatus: req.body?.status, reason: req.body?.reason, metadata: req.body?.metadata || {} }))));
router.patch('/cases/:caseId/assign', asyncRoute(async (req, res) => ok(res, await caseService.assignCase({
  caseId: req.params.caseId,
  actor: req.user,
  veterinarianId: req.body?.veterinarianId ?? null,
  paraveterinaryId: req.body?.paraveterinaryId ?? null,
  reason: req.body?.reason || '',
}))));

router.get('/cases/:caseId/fingerprint', asyncRoute(async (req, res) => {
  const found = await caseService.getCaseForUser(req.user, req.params.caseId);
  if (!found.record) return res.status(404).json({ success: false, message: 'Case not found.' });
  if (!found.allowed) return res.status(403).json({ success: false, message: 'You are not authorized for this case.' });
  const animalId = req.query.animalId || found.item.animalIds?.[0];
  if (!animalId) return res.status(409).json({ success: false, message: 'Case does not contain an animal identifier.' });
  return ok(res, await fingerprintService.getFingerprint({ ownerId: found.record.owner, animalId, isDemo: boolQuery(req.query.isDemo) ?? false }));
}));

router.get('/animals/:animalId/fingerprint', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  if (![CANONICAL_ROLES.FARMER, CANONICAL_ROLES.SYSTEM].includes(role)) return res.status(403).json({ success: false, message: 'Use the case-scoped fingerprint endpoint for assigned/clinical access.' });
  const ownerId = role === CANONICAL_ROLES.SYSTEM && req.query.ownerId ? req.query.ownerId : req.user._id;
  return ok(res, await fingerprintService.getFingerprint({ ownerId, animalId: req.params.animalId, isDemo: boolQuery(req.query.isDemo) ?? false }));
}));

router.get('/baselines/:animalId', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  const ownerId = role === CANONICAL_ROLES.SYSTEM && req.query.ownerId ? req.query.ownerId : req.user._id;
  if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'For clinical access, request baseline data through the case/fingerprint endpoint.' });
  return ok(res, await baselineService.computeAllBaselines({ ownerId, animalId: req.params.animalId, windowDays: Number(req.query.windowDays) || undefined, isDemo: boolQuery(req.query.isDemo) ?? false }));
}));

router.post('/telemetry/sessions/start', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'Only the animal owner or System Authority can start animal monitoring.' });
  const ownerId = role === CANONICAL_ROLES.SYSTEM && req.body?.ownerId ? req.body.ownerId : req.user._id;
  return created(res, await telemetryService.startMonitoringSession({
    ownerId,
    animalId: req.body?.animalId,
    deviceId: req.body?.deviceId,
    deviceName: req.body?.deviceName,
    transport: req.body?.transport,
    source: req.body?.source,
  }));
}));

router.post('/telemetry/sessions/:sessionId/stop', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'Only the animal owner or System Authority can stop animal monitoring.' });
  const ownerId = role === CANONICAL_ROLES.SYSTEM && req.body?.ownerId ? req.body.ownerId : req.user._id;
  return ok(res, await telemetryService.stopMonitoringSession({ ownerId, sessionId: req.params.sessionId }));
}));

router.get('/telemetry/sessions/active/:animalId', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'Use case-scoped access for clinical monitoring.' });
  const ownerId = role === CANONICAL_ROLES.SYSTEM && req.query.ownerId ? req.query.ownerId : req.user._id;
  return ok(res, await telemetryService.getActiveMonitoringSession({ ownerId, animalId: req.params.animalId }));
}));

router.post('/telemetry/devices/associate', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  let ownerId = req.user._id;
  if (role === CANONICAL_ROLES.SYSTEM && req.body?.ownerId) ownerId = req.body.ownerId;
  else if (role !== CANONICAL_ROLES.FARMER) return res.status(403).json({ success: false, message: 'Only the animal owner or System Authority can associate a physical telemetry device.' });
  return ok(res, await telemetryService.associateDevice({ ownerId, actor: req.user, animalId: req.body?.animalId, deviceId: req.body?.deviceId }));
}));

router.post('/telemetry/ingest', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  let ownerId = req.user._id;
  if (req.body?.caseId) {
    const found = await caseService.getCaseForUser(req.user, req.body.caseId);
    if (!found.record) return res.status(404).json({ success: false, message: 'Case not found.' });
    if (!found.allowed) return res.status(403).json({ success: false, message: 'You are not authorized for this case.' });
    ownerId = found.record.owner;
    if (req.body?.animalId && !found.record.animalIds.map(String).includes(String(req.body.animalId))) {
      return res.status(400).json({ success: false, message: 'Telemetry animal does not belong to the referenced case.' });
    }
  } else if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) {
    return res.status(400).json({ success: false, message: 'Non-farmer telemetry ingestion must reference an authorized case.' });
  }
  // The production endpoint is always real-device mode. Simulation is only
  // available through the separately restricted /telemetry/simulate route.
  return created(res, await telemetryService.ingestTelemetry({ ownerId, actor: req.user, payload: req.body, source: 'IOT', isDemo: false, demoRunId: '' }));
}));

router.delete('/telemetry/:animalId', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) {
    return res.status(403).json({ success: false, message: 'Only the animal owner or System Authority can clear telemetry data.' });
  }
  const ownerId = role === CANONICAL_ROLES.SYSTEM && req.body?.ownerId ? req.body.ownerId : req.user._id;
  return ok(res, await telemetryService.clearTelemetryData({ ownerId, animalId: req.params.animalId }));
}));

router.get('/telemetry/:animalId', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  let ownerId = req.user._id;
  if (role !== CANONICAL_ROLES.FARMER && role !== CANONICAL_ROLES.SYSTEM) {
    if (!req.query.caseId) return res.status(400).json({ success: false, message: 'caseId is required for clinical telemetry access.' });
    const found = await caseService.getCaseForUser(req.user, req.query.caseId);
    if (!found.allowed) return res.status(403).json({ success: false, message: 'You are not authorized for this case.' });
    ownerId = found.record.owner;
  } else if (role === CANONICAL_ROLES.SYSTEM && req.query.ownerId) ownerId = req.query.ownerId;
  return ok(res, await telemetryService.listTelemetry({ ownerId, animalId: req.params.animalId, from: req.query.from, to: req.query.to, limit: req.query.limit, isDemo: boolQuery(req.query.isDemo) }));
}));

router.post('/telemetry/simulate', asyncRoute(async (req, res) => {
  const role = canonicalRole(req.user.role);
  if (role !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'Telemetry simulator is restricted to System Authority controlled demos.' });
  const ownerId = req.body.ownerId || req.user._id;
  return created(res, await telemetryService.simulateTelemetry({ ownerId, actor: req.user, animalId: req.body.animalId, caseId: req.body.caseId, scenario: req.body.scenario, points: req.body.points, intervalMinutes: req.body.intervalMinutes, demoRunId: req.body.demoRunId }));
}));

router.post('/risk/evaluate', asyncRoute(async (req, res) => {
  const found = await caseService.getCaseForUser(req.user, req.body?.caseId);
  if (!found.record) return res.status(404).json({ success: false, message: 'Case not found.' });
  if (!found.allowed) return res.status(403).json({ success: false, message: 'You are not authorized for this case.' });
  return created(res, await riskService.evaluateRisk({ caseId: req.body.caseId, ownerId: found.record.owner, animalId: req.body.animalId, symptoms: req.body.symptoms, mortalityCount: req.body.mortalityCount, trigger: req.body.trigger || 'MANUAL', actor: req.user, isDemo: Boolean(req.body.isDemo), demoRunId: req.body.demoRunId }));
}));

router.get('/risk/case/:caseId', asyncRoute(async (req, res) => {
  const found = await caseService.getCaseForUser(req.user, req.params.caseId);
  if (!found.allowed) return res.status(found.record ? 403 : 404).json({ success: false, message: found.record ? 'You are not authorized for this case.' : 'Case not found.' });
  const rows = await RiskResult.find({ caseId: req.params.caseId }).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 30, 100)).lean();
  return ok(res, rows);
}));

router.post('/cases/:caseId/verify', requirePermission('risk:verify'), asyncRoute(async (req, res) => {
  const found = await caseService.getCaseForUser(req.user, req.params.caseId);
  if (!found.allowed) return res.status(found.record ? 403 : 404).json({ success: false, message: found.record ? 'You are not authorized for this case.' : 'Case not found.' });
  return ok(res, await verificationService.verifyRisk({ caseId: req.params.caseId, riskId: req.body.riskId, actor: req.user, action: req.body.action, reason: req.body.reason, evidence: req.body.evidence }));
}));

router.get('/diseases', asyncRoute(async (req, res) => ok(res, await diseaseService.listDiseases({ species: req.query.species, active: req.query.active === undefined ? true : boolQuery(req.query.active), q: req.query.q, limit: req.query.limit }))));
router.put('/diseases/:diseaseId', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'System Authority permission required.' });
  return ok(res, await diseaseService.upsertDisease({ ...req.body, diseaseId: req.params.diseaseId }, req.user));
}));
router.get('/models/status', (req, res) => ok(res, { diseaseRisk: modelAdapter.diseaseRiskStatus(), computerVision: modelAdapter.visionStatus() }));
router.post('/vision/screen', asyncRoute(async (req, res) => {
  const evidenceId = String(req.body?.evidenceId || '').trim();
  if (!evidenceId) return res.status(400).json({ success: false, message: 'evidenceId is required.' });
  const evidence = await Evidence.findOne({ $or: [{ evidenceId }, ...(mongoose.isValidObjectId(evidenceId) ? [{ gridFsFileId: evidenceId }] : [])] }).lean();
  if (!evidence) return res.status(404).json({ success: false, message: 'Evidence not found.' });
  if (evidence.caseId) {
    const found = await caseService.getCaseForUser(req.user, evidence.caseId);
    if (!found.allowed) return res.status(found.record ? 403 : 404).json({ success: false, message: found.record ? 'You are not authorized for this evidence.' : 'Case not found.' });
  } else if (String(evidence.owner) !== String(req.user._id) && canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) {
    return res.status(403).json({ success: false, message: 'You are not authorized for this evidence.' });
  }
  return ok(res, await modelAdapter.visionInference({ evidenceId: evidence.evidenceId, metadata: { ...(req.body?.metadata || {}), caseId: evidence.caseId, type: evidence.type } }));
}));

router.get('/clusters', requirePermission('surveillance:read', 'cluster:manage'), asyncRoute(async (req, res) => ok(res, await clusterService.listClusters({ geography: scopedGeography(req.user, { state: req.query.state, district: req.query.district, block: req.query.block, village: req.query.village }), status: req.query.status, isDemo: boolQuery(req.query.isDemo), limit: req.query.limit }))));
router.post('/clusters/rebuild', requirePermission('cluster:manage'), asyncRoute(async (req, res) => ok(res, await clusterService.rebuildClusters({ geography: scopedGeography(req.user, req.body.geography || {}), timeWindowHours: req.body.timeWindowHours, radiusKm: req.body.radiusKm, minCases: req.body.minCases, isDemo: Boolean(req.body.isDemo), demoRunId: req.body.demoRunId }))));

router.post('/exposures', requirePermission('cluster:manage', 'risk:verify'), asyncRoute(async (req, res) => {
  for (const endpoint of [req.body?.source, req.body?.target]) {
    const linkedCaseId = String(endpoint?.caseId || (String(endpoint?.type || '').toUpperCase() === 'CASE' ? endpoint?.id : '') || '').trim();
    if (!linkedCaseId) continue;
    const found = await caseService.getCaseForUser(req.user, linkedCaseId);
    if (!found.allowed) return res.status(found.record ? 403 : 404).json({ success: false, message: found.record ? 'You are not authorized for a referenced exposure case.' : 'Referenced case not found.' });
  }
  return created(res, await exposureService.createExposure(req.body));
}));
router.get('/exposures/case/:caseId', asyncRoute(async (req, res) => {
  const found = await caseService.getCaseForUser(req.user, req.params.caseId);
  if (!found.allowed) return res.status(found.record ? 403 : 404).json({ success: false, message: found.record ? 'You are not authorized for this case.' : 'Case not found.' });
  return ok(res, await exposureService.graphForCase(req.params.caseId, { isDemo: boolQuery(req.query.isDemo), limit: req.query.limit }));
}));

router.get('/gis/geojson', requirePermission('surveillance:read'), asyncRoute(async (req, res) => ok(res, await gisService.surveillanceGeoJson({ ...scopedGeography(req.user, { state: req.query.state, district: req.query.district, block: req.query.block, village: req.query.village }), from: req.query.from, to: req.query.to, isDemo: boolQuery(req.query.isDemo), limit: req.query.limit }))));
router.get('/gis/hierarchy', requirePermission('surveillance:read'), asyncRoute(async (req, res) => ok(res, await regionalRiskService.aggregateHierarchy({ since: req.query.since, geography: scopedGeography(req.user, { state: req.query.state, district: req.query.district, block: req.query.block, village: req.query.village }), isDemo: boolQuery(req.query.isDemo) ?? false }))));
router.get('/regional-risk/:level/:name', requirePermission('surveillance:read'), asyncRoute(async (req, res) => ok(res, await regionalRiskService.computeRegionalRisk({ level: req.params.level, name: req.params.name, geography: scopedGeography(req.user, { state: req.query.state, district: req.query.district, block: req.query.block, village: req.query.village, [String(req.params.level || '').toLowerCase()]: req.params.name }), days: req.query.days, isDemo: boolQuery(req.query.isDemo) ?? false }))));

router.post('/early-warning/run', requirePermission('early-warning:manage'), asyncRoute(async (req, res) => ok(res, await earlyWarningService.runReportWarning({ geography: scopedGeography(req.user, req.body.geography || {}), days: req.body.days, isDemo: Boolean(req.body.isDemo) }))));
router.get('/weather', asyncRoute(async (req, res) => ok(res, await weatherService.getWeather({ date: req.query.date, state: req.query.state, district: req.query.district, block: req.query.block, village: req.query.village, latitude: req.query.latitude, longitude: req.query.longitude }))));

router.post('/alerts', asyncRoute(async (req, res) => {
  if (![CANONICAL_ROLES.GOVERNMENT, CANONICAL_ROLES.SYSTEM, CANONICAL_ROLES.VETERINARIAN].includes(canonicalRole(req.user.role))) return res.status(403).json({ success: false, message: 'This role cannot create central alerts.' });
  return created(res, await alertService.createAlert({ actor: req.user, ...req.body }));
}));
router.get('/alerts', asyncRoute(async (req, res) => ok(res, await alertService.listAlerts?.({
  actor: req.user,
  status: req.query.status,
  severity: req.query.severity,
  caseId: req.query.caseId,
  page: req.query.page,
  limit: req.query.limit,
}) || { items: [] })));
router.patch('/alerts/:alertId/acknowledge', asyncRoute(async (req, res) => ok(res, await alertService.acknowledgeAlert({ alertId: req.params.alertId, actor: req.user, resolution: req.body?.resolution }))));

router.post('/cases/:caseId/treatments', requirePermission('treatment:manage'), asyncRoute(async (req, res) => created(res, await treatmentService.createTreatment({ actor: req.user, caseId: req.params.caseId, payload: req.body }), 'Treatment recorded.')));
router.get('/cases/:caseId/treatments', asyncRoute(async (req, res) => ok(res, await treatmentService.listTreatmentsForCase({ actor: req.user, caseId: req.params.caseId, page: req.query.page, limit: req.query.limit }))));
router.get('/treatments', requirePermission('treatment:manage'), asyncRoute(async (req, res) => ok(res, await treatmentService.listTreatmentsForVet({ actor: req.user, page: req.query.page, limit: req.query.limit }))));

router.post('/cases/:caseId/samples', requirePermission('sample:manage'), asyncRoute(async (req, res) => created(res, await sampleService.createSample({ caseId: req.params.caseId, actor: req.user, payload: req.body }))));
router.get('/samples', requirePermission('sample:manage', 'case:read-own', 'case:read-jurisdiction'), asyncRoute(async (req, res) => ok(res, await sampleService.listSamples({ actor: req.user, caseId: req.query.caseId, status: req.query.status, page: req.query.page, limit: req.query.limit }))));
router.patch('/samples/:sampleId/custody', requirePermission('sample:manage'), asyncRoute(async (req, res) => ok(res, await sampleService.addCustody({ sampleId: req.params.sampleId, actor: req.user, action: req.body.action, location: req.body.location, notes: req.body.notes, status: req.body.status }))));
router.post('/samples/:sampleId/results', requirePermission('lab:result'), asyncRoute(async (req, res) => created(res, await sampleService.submitLabResult({ sampleId: req.params.sampleId, actor: req.user, payload: req.body }))));
router.get('/lab-results', asyncRoute(async (req, res) => ok(res, await sampleService.listLabResults({ actor: req.user, caseId: req.query.caseId, sampleId: req.query.sampleId, outcome: req.query.outcome, page: req.query.page, limit: req.query.limit }))));
router.get('/samples/:sampleId/barcode.svg', requirePermission('sample:manage'), asyncRoute(async (req, res) => {
  const sample = await sampleService.findLabSample(req.params.sampleId, req.user);
  if (!sample) return res.status(404).type('text/plain').send('Sample not found.');
  return res.status(200).type('image/svg+xml').send(sampleService.barcodeSvg(req.params.sampleId));
}));

router.post('/containment', requirePermission('containment:manage'), asyncRoute(async (req, res) => created(res, await responseService.createContainment({ actor: req.user, payload: req.body }))));
router.patch('/containment/:zoneId', requirePermission('containment:manage'), asyncRoute(async (req, res) => ok(res, await responseService.updateContainment({ actor: req.user, zoneId: req.params.zoneId, status: req.body.status, endDate: req.body.endDate, reason: req.body.reason }))));
router.get('/containment', requirePermission('surveillance:read'), asyncRoute(async (req, res) => ok(res, await responseService.listContainment({ actor: req.user, status: req.query.status, district: req.query.district, isDemo: boolQuery(req.query.isDemo), limit: req.query.limit }))));

router.post('/campaigns', requirePermission('campaign:manage'), asyncRoute(async (req, res) => created(res, await responseService.createCampaign({ actor: req.user, payload: req.body }))));
router.patch('/campaigns/:campaignId/progress', requirePermission('campaign:manage'), asyncRoute(async (req, res) => ok(res, await responseService.updateCampaignProgress({ actor: req.user, campaignId: req.params.campaignId, dosesAdministered: req.body.dosesAdministered, increment: req.body.increment, status: req.body.status }))));
router.get('/campaigns', requirePermission('surveillance:read'), asyncRoute(async (req, res) => ok(res, await responseService.listCampaigns({ actor: req.user, status: req.query.status, district: req.query.district, isDemo: boolQuery(req.query.isDemo), limit: req.query.limit }))));

router.post('/cases/:caseId/followups', requirePermission('followup:manage'), asyncRoute(async (req, res) => created(res, await responseService.createFollowUp({ actor: req.user, caseId: req.params.caseId, payload: req.body }))));
router.patch('/followups/:followUpId', requirePermission('followup:manage'), asyncRoute(async (req, res) => ok(res, await responseService.updateFollowUp({ actor: req.user, followUpId: req.params.followUpId, payload: req.body }))));
router.get('/followups', asyncRoute(async (req, res) => ok(res, await responseService.listFollowUps({ actor: req.user, caseId: req.query.caseId, status: req.query.status, page: req.query.page, limit: req.query.limit }))));

router.post('/sync/events', requirePermission('sync:write-own', 'offline:sync'), asyncRoute(async (req, res) => ok(res, await syncService.processSyncEvent({ user: req.user, clientSubmissionId: req.body.clientSubmissionId, eventType: req.body.eventType, payload: req.body.payload || {}, localTimestamp: req.body.localTimestamp, gps: req.body.gps }))));

router.post('/channels/ivr/simulate', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'IVR simulator is restricted to System Authority.' });
  return ok(res, await channelService.simulateIvrSubmission({ ...req.body, simulatorActorId: String(req.user._id) }));
}));
router.post('/channels/whatsapp/simulate', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'WhatsApp simulator is restricted to System Authority.' });
  return ok(res, await channelService.simulateWhatsAppSubmission({ ...req.body, simulatorActorId: String(req.user._id) }));
}));
router.get('/channels/status', (req, res) => ok(res, channelService.integrationStatus()));

router.get('/advisory', asyncRoute(async (req, res) => ok(res, await advisoryService.advisoryFor({ species: req.query.species, symptoms: cleanArray(req.query.symptoms), riskPriority: req.query.risk, language: req.query.language }))));

router.post('/milk', requirePermission('milk:write'), asyncRoute(async (req, res) => created(res, await milkService.recordMilk({ ownerId: req.user._id, payload: req.body, isDemo: Boolean(req.body.isDemo) }))));
router.get('/food-safety/dealer', requirePermission('food-safety:read'), asyncRoute(async (req, res) => ok(res, await foodSafetyService.latestForDealer({ actor: req.user, district: req.query.district, limit: req.query.limit }))));

router.get('/system/platform-health', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'System Authority permission required.' });
  return ok(res, await platformService.health());
}));
router.get('/system/data-quality', asyncRoute(async (req, res) => {
  if (![CANONICAL_ROLES.SYSTEM, CANONICAL_ROLES.GOVERNMENT].includes(canonicalRole(req.user.role))) return res.status(403).json({ success: false, message: 'System Authority or Government Veterinary Authority permission required.' });
  return ok(res, await platformService.dataQuality());
}));

router.post('/demo/start', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'System Authority permission required.' });
  return created(res, await demoService.startDemo({ actor: req.user, farmerId: req.body.farmerId, animalId: req.body.animalId }));
}));
router.post('/demo/:runId/advance', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'System Authority permission required.' });
  return ok(res, await demoService.advanceDemo({ actor: req.user, runId: req.params.runId }));
}));
router.patch('/demo/:runId/state', asyncRoute(async (req, res) => {
  if (canonicalRole(req.user.role) !== CANONICAL_ROLES.SYSTEM) return res.status(403).json({ success: false, message: 'System Authority permission required.' });
  return ok(res, await demoService.setDemoState({ actor: req.user, runId: req.params.runId, status: req.body.status }));
}));

function cleanArray(value) {
  if (Array.isArray(value)) return value;
  return String(value || '').split(',').map((v) => v.trim()).filter(Boolean);
}

module.exports = router;
