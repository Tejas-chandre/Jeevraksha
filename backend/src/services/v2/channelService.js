const User = require('../../models/User');
const { createCanonicalHealthCase } = require('./captureService');
const { clean } = require('./domainUtils');
const config = require('../../config/jeevraksha2');

const findFarmerByCaller = async (mobile) => User.findOne({ mobile: clean(mobile), role: { $in: ['Farmer', 'farmer'] }, status: 'active' });

const parseIvr = (payload = {}) => ({
  service: clean(payload.service || 'HEALTH_ISSUE').toUpperCase(),
  language: clean(payload.language || 'en').toLowerCase(),
  animalId: clean(payload.animalId),
  species: clean(payload.species || payload.animalType),
  symptoms: Array.isArray(payload.symptoms) ? payload.symptoms : clean(payload.symptoms).split(',').map(clean).filter(Boolean),
  reportedIssue: clean(payload.reportedIssue || payload.issue),
  severity: clean(payload.severity),
  location: payload.location || {},
});

const simulateIvrSubmission = async (payload = {}) => {
  const caller = clean(payload.caller || payload.mobile);
  const farmer = await findFarmerByCaller(caller);
  if (!farmer) throw Object.assign(new Error('No active Farmer account is mapped to this caller number.'), { statusCode: 404 });
  const parsed = parseIvr(payload);
  if (parsed.service === 'CASE_STATUS') return { mode: 'SIMULATED', service: parsed.service, farmerId: String(farmer._id), message: 'Use the authenticated case-status endpoint with the canonical Case ID.' };
  if (!['HEALTH_ISSUE', 'MORTALITY', 'VACCINATION', 'VETERINARY_ASSISTANCE'].includes(parsed.service)) throw Object.assign(new Error('Unsupported IVR service.'), { statusCode: 400 });
  if (parsed.service !== 'HEALTH_ISSUE') return { mode: 'SIMULATED', integrationReady: true, structuredEvent: parsed, message: `${parsed.service} IVR parsing is implemented, but only health-issue case capture is connected to the v2 canonical Case pipeline in this endpoint.` };
  const result = await createCanonicalHealthCase({ farmer, actor: farmer, payload: parsed, sourceChannel: 'IVR_SIMULATOR', clientSubmissionId: clean(payload.clientSubmissionId), isDemo: Boolean(payload.isDemo), demoRunId: payload.demoRunId });
  return { mode: 'SIMULATED', liveTelephony: false, result };
};

const parseWhatsApp = (payload = {}) => ({
  animalId: clean(payload.animalId), species: clean(payload.species),
  symptoms: Array.isArray(payload.symptoms) ? payload.symptoms : clean(payload.text).split(/[,;\n]/).map(clean).filter(Boolean),
  reportedIssue: clean(payload.text || payload.reportedIssue), location: payload.location || {},
  evidence: payload.image ? [{ type: 'image', reference: clean(payload.image) }] : [],
});

const simulateWhatsAppSubmission = async (payload = {}) => {
  const caller = clean(payload.from || payload.mobile);
  const farmer = await findFarmerByCaller(caller);
  if (!farmer) throw Object.assign(new Error('No active Farmer account is mapped to this assisted-channel sender.'), { statusCode: 404 });
  if (payload.caseId && clean(payload.intent).toUpperCase() === 'CASE_STATUS') return { mode: 'SIMULATED', intent: 'CASE_STATUS', caseId: clean(payload.caseId), message: 'Case-status lookup is available through the authenticated case API.' };
  const parsed = parseWhatsApp(payload);
  const result = await createCanonicalHealthCase({ farmer, actor: farmer, payload: parsed, sourceChannel: 'WHATSAPP_SIMULATOR', clientSubmissionId: clean(payload.clientSubmissionId), isDemo: Boolean(payload.isDemo), demoRunId: payload.demoRunId });
  return { mode: 'SIMULATED', liveWhatsApp: false, result };
};

const integrationStatus = () => ({
  ivr: { live: false, status: config.external.telephonyWebhookSecret ? 'INTEGRATION_READY' : 'SIMULATED', simulatorAvailable: true, credentialsConfigured: Boolean(config.external.telephonyWebhookSecret) },
  whatsapp: { live: false, status: config.external.whatsAppWebhookSecret ? 'INTEGRATION_READY' : 'SIMULATED', simulatorAvailable: true, credentialsConfigured: Boolean(config.external.whatsAppWebhookSecret) },
});

module.exports = { findFarmerByCaller, parseIvr, simulateIvrSubmission, parseWhatsApp, simulateWhatsAppSubmission, integrationStatus };
