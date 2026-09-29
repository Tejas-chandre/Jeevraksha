const Exposure = require('../../models/Exposure');
const { randomId, clean, clamp, round } = require('./domainUtils');

const calculateExposureScore = ({ distanceKm = null, durationMinutes = null, relationshipType = 'OTHER', transmissionRelevance = 0.5, sourceRisk = 0 } = {}) => {
  const relationWeights = { SAME_FARM: 0.9, PROXIMITY: 0.65, ANIMAL_MOVEMENT: 0.9, COMMON_SOURCE: 0.85, SHARED_CONTACT: 0.8, OTHER: 0.5 };
  const relation = relationWeights[clean(relationshipType).toUpperCase()] ?? 0.5;
  const proximity = distanceKm == null ? 0.5 : Math.max(0, 1 - Number(distanceKm) / 20);
  const duration = durationMinutes == null ? 0.5 : Math.min(1, Number(durationMinutes) / 240);
  const source = clamp(Number(sourceRisk) / 100, 0, 1);
  return round(clamp((relation * 0.3 + proximity * 0.2 + duration * 0.15 + clamp(transmissionRelevance, 0, 1) * 0.2 + source * 0.15) * 100, 0, 100), 1);
};

const createExposure = async (payload = {}) => {
  const relationshipType = clean(payload.relationshipType).toUpperCase();
  if (!payload.source?.type || !payload.source?.id || !payload.target?.type || !payload.target?.id || !relationshipType) throw Object.assign(new Error('source, target and relationshipType are required.'), { statusCode: 400 });
  const exposureScore = calculateExposureScore(payload);
  const doc = await Exposure.create({
    exposureId: randomId('EXP'), source: payload.source, target: payload.target, relationshipType,
    distanceKm: payload.distanceKm ?? null, durationMinutes: payload.durationMinutes ?? null,
    transmissionRelevance: payload.transmissionRelevance ?? 0.5, sourceRisk: payload.sourceRisk ?? 0,
    exposureScore, evidence: payload.evidence || {}, status: 'POSSIBLE', isDemo: Boolean(payload.isDemo),
  });
  return { ...doc.toObject(), interpretation: 'Possible exposure link only; this does not prove transmission.' };
};

const graphForCase = async (caseId, { isDemo, limit = 200 } = {}) => {
  const query = { $or: [{ 'source.caseId': clean(caseId) }, { 'target.caseId': clean(caseId) }, { 'source.id': clean(caseId) }, { 'target.id': clean(caseId) }] };
  if (typeof isDemo === 'boolean') query.isDemo = isDemo;
  const edges = await Exposure.find(query).sort({ exposureScore: -1 }).limit(Math.min(Number(limit) || 200, 1000)).lean();
  const nodes = new Map();
  edges.forEach((e) => { [e.source, e.target].forEach((n) => nodes.set(`${n.type}:${n.id}`, { ...n, nodeKey: `${n.type}:${n.id}` })); });
  return { nodes: [...nodes.values()], edges: edges.map((e) => ({ ...e, possibleExposureOnly: true })) };
};

module.exports = { calculateExposureScore, createExposure, graphForCase };
