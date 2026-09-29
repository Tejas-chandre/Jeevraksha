const RoleRecord = require('../../models/RoleRecord');
const RiskResult = require('../../models/RiskResult');
const Cluster = require('../../models/Cluster');
const HealthEvent = require('../../models/HealthEvent');
const { clean, clamp, round } = require('./domainUtils');

const geographyFilter = (level, name, geography = {}) => {
  const key = clean(level).toLowerCase();
  if (!['village', 'block', 'district'].includes(key)) throw Object.assign(new Error('level must be village, block or district.'), { statusCode: 400 });
  return {
    ...(clean(geography.state) ? { 'geography.state': clean(geography.state) } : {}),
    ...(clean(geography.district) ? { 'geography.district': clean(geography.district) } : {}),
    ...(clean(geography.block) ? { 'geography.block': clean(geography.block) } : {}),
    ...(clean(geography.village) ? { 'geography.village': clean(geography.village) } : {}),
    [`geography.${key}`]: clean(name),
  };
};

const computeRegionalRisk = async ({ level, name, geography = {}, days = 7, isDemo = false }) => {
  const geoQuery = geographyFilter(level, name, geography);
  const since = new Date(Date.now() - Number(days) * 86400000);
  const events = await HealthEvent.find({ ...geoQuery, eventAt: { $gte: since }, caseId: { $ne: '' }, isDemo }).select('caseId eventType severity eventAt').lean();
  const caseIds = [...new Set(events.map((e) => e.caseId).filter(Boolean))];
  const risks = caseIds.length ? await RiskResult.find({ caseId: { $in: caseIds }, isDemo }).sort({ createdAt: -1 }).lean() : [];
  const latest = new Map();
  risks.forEach((r) => { if (!latest.has(r.caseId)) latest.set(r.caseId, r); });
  const uniqueRisks = [...latest.values()];
  const highCount = uniqueRisks.filter((r) => r.priority === 'HIGH').length;
  const mortality = events.filter((e) => String(e.eventType).includes('MORTAL')).length;
  const clusters = await Cluster.find({ ...geoQuery, status: { $in: ['ACTIVE', 'MONITORING'] }, lastSeen: { $gte: since }, isDemo }).lean();
  const midPoint = new Date(Date.now() - Number(days) * 86400000 / 2);
  const recentCases = new Set(events.filter((e) => new Date(e.eventAt) >= midPoint).map((e) => e.caseId)).size;
  const olderCases = Math.max(0, caseIds.length - recentCases);
  const growthRate = olderCases ? (recentCases - olderCases) / olderCases : recentCases > 0 ? 1 : 0;
  const highRatio = caseIds.length ? highCount / caseIds.length : 0;
  const score = round(clamp(caseIds.length * 3 + Math.max(0, growthRate) * 20 + mortality * 10 + highRatio * 35 + clusters.length * 8, 0, 100), 1);
  const risk = score >= 60 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW';
  const reasons = [];
  if (caseIds.length) reasons.push(`${caseIds.length} unique recent case(s)`);
  if (growthRate > 0) reasons.push(`case growth ${(growthRate * 100).toFixed(0)}% across the selected window halves`);
  if (mortality) reasons.push(`${mortality} mortality event(s)`);
  if (highCount) reasons.push(`${highCount} high-risk case(s)`);
  if (clusters.length) reasons.push(`${clusters.length} active cluster(s)`);
  return { level: clean(level).toUpperCase(), name: clean(name), score, risk, reasons, metrics: { uniqueCases: caseIds.length, highRiskCases: highCount, highRiskRatio: round(highRatio, 3), mortalityEvents: mortality, activeClusters: clusters.length, growthRate: round(growthRate, 3) }, windowDays: Number(days), isDemo };
};

const aggregateHierarchy = async ({ since = new Date(Date.now() - 7 * 86400000), geography = {}, isDemo = false } = {}) => {
  const match = { eventAt: { $gte: new Date(since) }, caseId: { $ne: '' }, isDemo };
  if (clean(geography.state)) match['geography.state'] = clean(geography.state);
  if (clean(geography.district)) match['geography.district'] = clean(geography.district);
  if (clean(geography.block)) match['geography.block'] = clean(geography.block);
  if (clean(geography.village)) match['geography.village'] = clean(geography.village);
  const pipeline = [
    { $match: match },
    { $group: { _id: { caseId: '$caseId', village: '$geography.village', block: '$geography.block', district: '$geography.district' }, animalIds: { $addToSet: '$animalId' }, latest: { $max: '$eventAt' } } },
    { $group: { _id: { village: '$_id.village', block: '$_id.block', district: '$_id.district' }, uniqueCases: { $sum: 1 }, animalIds: { $push: '$animalIds' }, latest: { $max: '$latest' } } },
  ];
  const rows = await HealthEvent.aggregate(pipeline);
  return rows.map((r) => ({ geography: r._id, uniqueCases: r.uniqueCases, uniqueAnimals: new Set((r.animalIds || []).flat().filter(Boolean)).size, latest: r.latest }));
};

module.exports = { computeRegionalRisk, aggregateHierarchy, geographyFilter };
