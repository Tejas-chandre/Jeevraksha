const HealthEvent = require('../../models/HealthEvent');
const Cluster = require('../../models/Cluster');
const ContainmentZone = require('../../models/ContainmentZone');
const RiskResult = require('../../models/RiskResult');
const { clean } = require('./domainUtils');

const geoQuery = (filters = {}) => {
  const q = {};
  if (filters.state) q['geography.state'] = clean(filters.state);
  if (filters.district) q['geography.district'] = clean(filters.district);
  if (filters.block) q['geography.block'] = clean(filters.block);
  if (filters.village) q['geography.village'] = clean(filters.village);
  if (filters.from || filters.to) q.eventAt = { ...(filters.from ? { $gte: new Date(filters.from) } : {}), ...(filters.to ? { $lte: new Date(filters.to) } : {}) };
  if (typeof filters.isDemo === 'boolean') q.isDemo = filters.isDemo;
  return q;
};

const surveillanceGeoJson = async (filters = {}) => {
  const q = geoQuery(filters);
  q.location = { $exists: true };
  q.caseId = { $ne: '' };
  const events = await HealthEvent.find(q).sort({ eventAt: -1 }).limit(Math.min(Number(filters.limit) || 1000, 5000)).lean();
  const latestByCase = new Map();
  events.forEach((e) => { if (!latestByCase.has(e.caseId) && e.location?.coordinates?.length === 2) latestByCase.set(e.caseId, e); });
  const caseIds = [...latestByCase.keys()];
  const risks = caseIds.length ? await RiskResult.find({ caseId: { $in: caseIds }, ...(typeof filters.isDemo === 'boolean' ? { isDemo: filters.isDemo } : {}) }).sort({ createdAt: -1 }).lean() : [];
  const riskByCase = new Map();
  risks.forEach((r) => { if (!riskByCase.has(r.caseId)) riskByCase.set(r.caseId, r); });
  const caseFeatures = [...latestByCase.values()].map((e) => {
    const risk = riskByCase.get(e.caseId);
    return { type: 'Feature', geometry: e.location, properties: { featureType: 'CASE', caseId: e.caseId, animalId: e.animalId, eventType: e.eventType, eventAt: e.eventAt, risk: risk?.priority || 'UNKNOWN', riskScore: risk?.score ?? null, verification: risk?.verificationStatus || 'PENDING', geography: e.geography } };
  });
  const clusterQuery = { status: { $in: ['ACTIVE', 'MONITORING'] } };
  if (filters.state) clusterQuery['geography.state'] = clean(filters.state);
  if (filters.district) clusterQuery['geography.district'] = clean(filters.district);
  if (filters.block) clusterQuery['geography.block'] = clean(filters.block);
  if (filters.village) clusterQuery['geography.village'] = clean(filters.village);
  if (typeof filters.isDemo === 'boolean') clusterQuery.isDemo = filters.isDemo;
  const clusters = await Cluster.find(clusterQuery).sort({ lastSeen: -1 }).limit(500).lean();
  const clusterFeatures = clusters.map((c) => ({ type: 'Feature', geometry: c.centroid, properties: { featureType: 'CLUSTER', clusterId: c.clusterId, severity: c.severity, caseCount: c.caseCount, uniqueAnimalCount: c.uniqueAnimalCount, radiusKm: c.radiusKm, firstSeen: c.firstSeen, lastSeen: c.lastSeen, geography: c.geography } }));
  const zones = await ContainmentZone.find({
    status: 'ACTIVE',
    ...(filters.state ? { 'geography.state': clean(filters.state) } : {}),
    ...(filters.district ? { 'geography.district': clean(filters.district) } : {}),
    ...(filters.block ? { 'geography.block': clean(filters.block) } : {}),
    ...(filters.village ? { 'geography.village': clean(filters.village) } : {}),
    ...(typeof filters.isDemo === 'boolean' ? { isDemo: filters.isDemo } : {}),
  }).limit(500).lean();
  const zoneFeatures = zones.filter((z) => z.geometry?.type && z.geometry?.coordinates).map((z) => ({ type: 'Feature', geometry: z.geometry, properties: { featureType: 'CONTAINMENT', zoneId: z.zoneId, caseId: z.caseId, clusterId: z.clusterId, reason: z.reason, movementRestriction: z.movementRestriction, status: z.status } }));
  return { type: 'FeatureCollection', features: [...caseFeatures, ...clusterFeatures, ...zoneFeatures], metadata: { caseCount: caseFeatures.length, clusterCount: clusterFeatures.length, containmentCount: zoneFeatures.length, generatedAt: new Date().toISOString() } };
};

module.exports = { surveillanceGeoJson, geoQuery };
