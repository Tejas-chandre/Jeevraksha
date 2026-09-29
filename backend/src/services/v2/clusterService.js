const Cluster = require('../../models/Cluster');
const HealthEvent = require('../../models/HealthEvent');
const RiskResult = require('../../models/RiskResult');
const config = require('../../config/jeevraksha2');
const { haversineKm, randomId, clean, round } = require('./domainUtils');

const regionQueryFrom = (geography = {}) => ({
  ...(clean(geography.state) ? { 'geography.state': clean(geography.state) } : {}),
  ...(clean(geography.district) ? { 'geography.district': clean(geography.district) } : {}),
  ...(clean(geography.block) ? { 'geography.block': clean(geography.block) } : {}),
  ...(clean(geography.village) ? { 'geography.village': clean(geography.village) } : {}),
});

const dbscan = (points, epsKm = config.cluster.radiusKm, minPoints = config.cluster.minCases) => {
  const labels = Array(points.length).fill(undefined);
  let clusterIndex = 0;
  const neighborsOf = (index) => points.map((point, j) => ({ j, d: haversineKm(point.coordinates, points[j].coordinates) })).filter((x) => x.d != null && x.d <= epsKm).map((x) => x.j);
  const expand = (index, neighbors, label) => {
    labels[index] = label;
    const queue = [...neighbors];
    const seen = new Set(queue);
    while (queue.length) {
      const j = queue.shift();
      if (labels[j] === -1) labels[j] = label;
      if (labels[j] !== undefined) continue;
      labels[j] = label;
      const next = neighborsOf(j);
      if (next.length >= minPoints) for (const n of next) if (!seen.has(n)) { seen.add(n); queue.push(n); }
    }
  };
  for (let i = 0; i < points.length; i += 1) {
    if (labels[i] !== undefined) continue;
    const neighbors = neighborsOf(i);
    if (neighbors.length < minPoints) labels[i] = -1;
    else { expand(i, neighbors, clusterIndex); clusterIndex += 1; }
  }
  return labels;
};

const deriveCentroid = (points) => {
  const lon = points.reduce((sum, p) => sum + p.coordinates[0], 0) / points.length;
  const lat = points.reduce((sum, p) => sum + p.coordinates[1], 0) / points.length;
  return [lon, lat];
};

const rebuildClusters = async ({ geography = {}, timeWindowHours = config.cluster.timeWindowHours, radiusKm = config.cluster.radiusKm, minCases = config.cluster.minCases, isDemo = false, demoRunId = '' } = {}) => {
  const since = new Date(Date.now() - Number(timeWindowHours) * 3600000);
  const events = await HealthEvent.find({ eventAt: { $gte: since }, location: { $exists: true }, caseId: { $ne: '' }, isDemo, ...regionQueryFrom(geography) }).sort({ eventAt: 1 }).lean();
  const uniqueByCase = new Map();
  for (const event of events) {
    if (!event.location?.coordinates?.length) continue;
    const prior = uniqueByCase.get(event.caseId);
    if (!prior || new Date(event.eventAt) > new Date(prior.eventAt)) uniqueByCase.set(event.caseId, event);
  }
  const points = [...uniqueByCase.values()].map((e) => ({ caseId: e.caseId, animalId: e.animalId, coordinates: e.location.coordinates.map(Number), eventAt: e.eventAt, geography: e.geography }));
  const labels = dbscan(points, Number(radiusKm), Number(minCases));
  const groups = new Map();
  labels.forEach((label, index) => { if (label >= 0) { if (!groups.has(label)) groups.set(label, []); groups.get(label).push(points[index]); } });
  const stored = [];
  for (const [, group] of groups) {
    const caseIds = [...new Set(group.map((p) => p.caseId))];
    const risks = await RiskResult.find({ caseId: { $in: caseIds }, isDemo }).sort({ createdAt: -1 }).lean();
    const latestRiskByCase = new Map();
    risks.forEach((r) => { if (!latestRiskByCase.has(r.caseId)) latestRiskByCase.set(r.caseId, r); });
    const high = [...latestRiskByCase.values()].filter((r) => r.priority === 'HIGH').length;
    const severity = high >= Math.max(2, Math.ceil(caseIds.length / 2)) ? 'HIGH' : high > 0 ? 'MEDIUM' : 'LOW';
    const centroid = deriveCentroid(group);
    const calculatedRadius = Math.max(...group.map((p) => haversineKm(centroid, p.coordinates) || 0), 0);
    const geographyValue = group[0]?.geography || {};
    const clusterId = `CL-${new Date().getFullYear()}-${require('crypto').createHash('sha1').update(caseIds.sort().join('|')).digest('hex').slice(0, 10).toUpperCase()}`;
    const doc = await Cluster.findOneAndUpdate({ clusterId }, { $set: {
      clusterId, centroid: { type: 'Point', coordinates: centroid }, radiusKm: round(calculatedRadius, 3), caseIds,
      animalIds: [...new Set(group.map((p) => p.animalId).filter(Boolean))], caseCount: caseIds.length,
      uniqueAnimalCount: new Set(group.map((p) => p.animalId).filter(Boolean)).size, severity,
      firstSeen: new Date(Math.min(...group.map((p) => new Date(p.eventAt).getTime()))), lastSeen: new Date(Math.max(...group.map((p) => new Date(p.eventAt).getTime()))),
      relatedDiseaseCandidates: [...latestRiskByCase.values()].flatMap((r) => r.diseaseCandidates || []).slice(0, 20), status: 'ACTIVE',
      geography: geographyValue, timeWindowHours: Number(timeWindowHours), isDemo, demoRunId: clean(demoRunId),
    } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
    stored.push(doc);
  }
  return { method: 'DBSCAN_HAVERSINE', radiusKm: Number(radiusKm), timeWindowHours: Number(timeWindowHours), pointCount: points.length, clusterCount: stored.length, clusters: stored };
};

const listClusters = async ({ geography = {}, status, isDemo, limit = 100 } = {}) => {
  const query = { ...regionQueryFrom(geography) };
  if (status) query.status = clean(status).toUpperCase();
  if (typeof isDemo === 'boolean') query.isDemo = isDemo;
  return Cluster.find(query).sort({ lastSeen: -1 }).limit(Math.min(Number(limit) || 100, 500)).lean();
};

module.exports = { dbscan, rebuildClusters, listClusters, deriveCentroid, regionQueryFrom };
