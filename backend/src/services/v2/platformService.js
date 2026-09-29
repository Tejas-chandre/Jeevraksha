const mongoose = require('mongoose');
const HealthEvent = require('../../models/HealthEvent');
const Telemetry = require('../../models/Telemetry');
const RiskResult = require('../../models/RiskResult');
const SyncEvent = require('../../models/SyncEvent');
const DiseaseKnowledge = require('../../models/DiseaseKnowledge');
const { diseaseRiskStatus, visionStatus } = require('./modelAdapterService');
const { integrationStatus } = require('./channelService');
const weather = require('./weatherService');

const integrationReadiness = () => ({
  diseaseRiskML: diseaseRiskStatus(), computerVision: visionStatus(), channels: integrationStatus(), weather: weather.status(),
  physicalIoT: { live: false, status: 'SIMULATED', simulatorAvailable: true, note: 'No physical device deployment is claimed.' },
  governmentApi: { live: false, status: 'INTEGRATION_READY', note: 'Versioned REST adapter boundary is present; no government credentials/API contract are bundled.' },
});

const dataQuality = async () => {
  const [eventsMissingCase, telemetryOutOfLink, risksInconclusive, failedSync, diseaseDrafts] = await Promise.all([
    HealthEvent.countDocuments({ caseId: '' }),
    Telemetry.countDocuments({ animalId: '' }),
    RiskResult.countDocuments({ priority: 'INCONCLUSIVE' }),
    SyncEvent.countDocuments({ status: 'FAILED' }),
    DiseaseKnowledge.countDocuments({ validationStatus: { $ne: 'APPROVED' }, active: true }),
  ]);
  return { eventsMissingCase, telemetryMissingAnimal: telemetryOutOfLink, inconclusiveRiskResults: risksInconclusive, failedSyncEvents: failedSync, diseaseKnowledgeAwaitingApproval: diseaseDrafts };
};

const health = async () => ({ databaseState: mongoose.connection.readyState, databaseConnected: mongoose.connection.readyState === 1, integrationReadiness: integrationReadiness(), dataQuality: mongoose.connection.readyState === 1 ? await dataQuality() : null, generatedAt: new Date().toISOString() });
module.exports = { integrationReadiness, dataQuality, health };
