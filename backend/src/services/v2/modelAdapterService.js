const config = require('../../config/jeevraksha2');
const runDiseaseRiskModel = require('../../ml/diseaseRiskRunner');

const diseaseRiskStatus = () => ({
  name: 'disease-risk-ml',
  status: 'AVAILABLE_REAL_SOURCE_MODEL',
  live: true,
  serviceConfigured: true,
  contractVersion: 'local-v1',
  reason: 'A local Random Forest disease-risk model is available using real-source disease surveillance data plus a source-derived clinical-sign evidence layer. It is not clinically validated.',
  validation: 'REAL_SOURCE_RESEARCH_MODEL',
});

const visionStatus = () => ({
  name: 'computer-vision-screening',
  status: config.external.visionServiceUrl && config.external.visionContractVersion ? 'INTEGRATION_READY' : 'INTEGRATION_READY_NO_VALIDATED_MODEL',
  live: false,
  serviceConfigured: Boolean(config.external.visionServiceUrl),
  contractVersion: config.external.visionContractVersion || null,
  reason: 'No validated vision model artifact was found in the repository. The interface returns INCONCLUSIVE instead of fabricating predictions.',
});

const diseaseRiskInference = async (features = {}) => {
  try {
    const result = await runDiseaseRiskModel(features);
    return { ...result, ...diseaseRiskStatus() };
  } catch (error) {
    return {
      used: false,
      state: 'INCONCLUSIVE',
      risk: 'INCONCLUSIVE',
      confidence: 0,
      probabilities: {},
      error: error.message,
      ...diseaseRiskStatus(),
      status: 'MODEL_RUNTIME_ERROR',
    };
  }
};

const visionInference = async ({ evidenceId = '', metadata = {} } = {}) => ({
  used: false,
  state: 'INCONCLUSIVE',
  confidence: 0,
  probabilities: {},
  evidenceId,
  metadata,
  recommendedNextStep: 'Veterinary/field verification is required; image screening is unavailable without a validated model.',
  ...visionStatus(),
});

module.exports = { diseaseRiskStatus, visionStatus, diseaseRiskInference, visionInference };
