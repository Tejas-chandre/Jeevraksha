const { matchCandidates } = require('./diseaseKnowledgeService');
const { clean } = require('./domainUtils');

const advisoryFor = async ({ species, symptoms = [], riskPriority = 'LOW', language = 'en' } = {}) => {
  const candidates = await matchCandidates({ species, symptoms });
  const lang = ['en', 'hi', 'mr'].includes(clean(language).toLowerCase()) ? clean(language).toLowerCase() : 'en';
  const high = clean(riskPriority).toUpperCase() === 'HIGH';
  const items = candidates.map((c) => ({ diseaseId: c.diseaseId, name: c.localizedNames?.[lang] || c.diseaseName, prevention: undefined, decisionSupportOnly: true }));
  return {
    language: lang,
    riskPriority: clean(riskPriority).toUpperCase(),
    safetyMessage: high
      ? 'Urgent veterinary verification is recommended. Use the veterinary-assistance/referral workflow; do not rely on chat or screening alone.'
      : 'Monitor the animal, record changes, and contact a veterinarian if signs persist or worsen.',
    diseaseCandidates: items,
    veterinaryAssistanceRecommended: high,
    medicalCertainty: 'NOT_A_DIAGNOSIS',
  };
};

module.exports = { advisoryFor };
