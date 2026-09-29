const DiseaseKnowledge = require('../../models/DiseaseKnowledge');
const { clean, lower, normalizeSymptoms } = require('./domainUtils');

const listDiseases = async ({ species, active = true, q = '', limit = 100 } = {}) => {
  const query = {};
  if (active !== undefined) query.active = Boolean(active);
  if (species) { const escaped = String(clean(species)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); query.species = { $in: [new RegExp(`^${escaped}$`, 'i'), 'All'] }; }
  if (q) query.$or = [
    { diseaseId: { $regex: clean(q), $options: 'i' } },
    { 'name.en': { $regex: clean(q), $options: 'i' } },
    { 'name.hi': { $regex: clean(q), $options: 'i' } },
    { 'name.mr': { $regex: clean(q), $options: 'i' } },
  ];
  return DiseaseKnowledge.find(query).sort({ 'name.en': 1 }).limit(Math.min(Number(limit) || 100, 500)).lean();
};

const matchCandidates = async ({ species, symptoms = [], limit = 5 } = {}) => {
  const normalized = normalizeSymptoms(symptoms).map(lower);
  if (!normalized.length) return [];
  const diseases = await listDiseases({ species, active: true, limit: 500 });
  return diseases.map((disease) => {
    const symptomSet = new Set((disease.symptoms || []).map(lower));
    const hallmark = new Set((disease.hallmarkSymptoms || []).map(lower));
    const matched = normalized.filter((s) => symptomSet.has(s) || hallmark.has(s));
    const hallmarkMatched = matched.filter((s) => hallmark.has(s));
    const score = Math.min(1, (matched.length / Math.max(normalized.length, 1)) * 0.75 + hallmarkMatched.length * 0.15);
    return {
      diseaseId: disease.diseaseId,
      diseaseName: disease.name?.en || disease.name?.mr || disease.name?.hi || disease.diseaseId,
      localizedNames: disease.name || {},
      matchedSymptoms: matched,
      missingHallmarkSymptoms: [...hallmark].filter((s) => !normalized.includes(s)),
      zoonotic: Boolean(disease.zoonotic),
      notifiable: Boolean(disease.notifiable),
      severity: disease.severity,
      urgency: disease.urgency || 'MEDIUM',
      riskFactors: disease.riskFactors || [],
      seasonality: disease.seasonality || {},
      classificationNote: disease.classificationNote || '',
      matchScore: Number(score.toFixed(3)),
      knowledgeVersion: disease.version,
      validationStatus: disease.validationStatus || 'DRAFT',
      prevention: disease.prevention || {},
      advisory: disease.advisory || {},
      decisionSupportOnly: true,
    };
  }).filter((item) => item.matchedSymptoms.length).sort((a, b) => b.matchScore - a.matchScore).slice(0, limit);
};

const upsertDisease = async (payload, actor) => {
  const diseaseId = clean(payload?.diseaseId);
  const diseaseName = clean(payload?.diseaseName || payload?.name?.en);
  if (!diseaseId || !diseaseName) throw Object.assign(new Error('diseaseId and diseaseName are required.'), { statusCode: 400 });
  const update = {
    diseaseId,
    name: {
      en: clean(payload?.localizedNames?.en || payload?.name?.en || diseaseName),
      hi: clean(payload?.localizedNames?.hi || payload?.name?.hi),
      mr: clean(payload?.localizedNames?.mr || payload?.name?.mr),
    },
    species: Array.isArray(payload.species) ? payload.species.map(clean).filter(Boolean) : [],
    symptoms: normalizeSymptoms(payload.symptoms),
    hallmarkSymptoms: normalizeSymptoms(payload.hallmarkSymptoms),
    transmissionModes: Array.isArray(payload.transmissionModes) ? payload.transmissionModes.map(clean).filter(Boolean) : [],
    riskFactors: Array.isArray(payload.riskFactors) ? payload.riskFactors.map(clean).filter(Boolean) : [],
    seasonality: payload.seasonality || {},
    urgency: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(clean(payload.urgency).toUpperCase()) ? clean(payload.urgency).toUpperCase() : 'MEDIUM',
    severity: clean(payload.severity || 'MEDIUM').toUpperCase(),
    zoonotic: Boolean(payload.zoonotic),
    notifiable: Boolean(payload.notifiable),
    prevention: payload.prevention || {},
    advisory: payload.advisory || {},
    symptomMappings: payload.symptomMappings || {},
    version: Number(payload.version) || 1,
    validationStatus: ['DRAFT', 'REVIEWED', 'APPROVED'].includes(clean(payload.validationStatus).toUpperCase()) ? clean(payload.validationStatus).toUpperCase() : 'DRAFT',
    sourceReference: clean(payload.sourceReference),
    classificationNote: clean(payload.classificationNote),
    active: payload.active !== false,
    updatedBy: actor?._id || null,
  };
  return DiseaseKnowledge.findOneAndUpdate({ diseaseId }, { $set: update }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }).lean();
};

module.exports = { listDiseases, matchCandidates, upsertDisease };
