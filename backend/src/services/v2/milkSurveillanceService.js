const MilkCollection = require('../../models/MilkCollection');
const Farm = require('../../models/Farm');
const { getWeather } = require('./weatherService');
const { clean, round, clamp } = require('./domainUtils');

const recordMilk = async ({ ownerId, payload = {}, isDemo = false }) => {
  const date = new Date(payload.date || Date.now());
  const observedYield = Number(payload.observedYield);
  if (Number.isNaN(date.valueOf()) || !Number.isFinite(observedYield) || observedYield < 0) throw Object.assign(new Error('Valid date and non-negative observedYield are required.'), { statusCode: 400 });
  if (payload.clientSubmissionId) {
    const existing = await MilkCollection.findOne({ owner: ownerId, clientSubmissionId: clean(payload.clientSubmissionId) }).lean();
    if (existing) return { record: existing, duplicate: true };
  }
  const farm = payload.farmId ? await Farm.findOne({ owner: ownerId, $or: [{ _id: payload.farmId }, { farmName: payload.farmId }] }).lean().catch(() => null) : await Farm.findOne({ owner: ownerId, status: 'active' }).sort({ createdAt: 1 }).lean();
  const history = await MilkCollection.find({ owner: ownerId, ...(farm?._id ? { farm: farm._id } : {}), date: { $lt: date }, isDemo }).sort({ date: -1 }).limit(14).lean();
  const historical = history.map((r) => Number(r.observedYield)).filter(Number.isFinite);
  const expectedYield = historical.length ? historical.reduce((a, b) => a + b, 0) / historical.length : observedYield;
  const residual = observedYield - expectedYield;
  const deviationPct = expectedYield > 0 ? residual / expectedYield : 0;
  const anomalyScore = round(clamp(Math.abs(deviationPct) * 100, 0, 100), 1);
  const priorPersistent = history.filter((r) => r.status !== 'NORMAL').slice(0, 2).length;
  const persistenceDays = Math.abs(deviationPct) >= 0.2 ? priorPersistent + 1 : 0;
  const status = Math.abs(deviationPct) >= 0.3 && persistenceDays >= 2 ? 'ANOMALY' : Math.abs(deviationPct) >= 0.2 ? 'WATCH' : 'NORMAL';
  const weatherContext = await getWeather({ date, state: farm?.state, district: farm?.district, block: farm?.block, village: farm?.village, latitude: farm?.latitude, longitude: farm?.longitude });
  const reason = status === 'NORMAL' ? 'Observed yield is within the recent farm baseline.' : `Observed yield is ${Math.abs(round(deviationPct * 100, 1))}% ${residual < 0 ? 'below' : 'above'} recent baseline; ${persistenceDays} day(s) of persistence.`;
  const doc = await MilkCollection.create({ owner: ownerId, farm: farm?._id || null, farmId: clean(farm?._id || payload.farmId), village: clean(payload.village || farm?.village), district: clean(payload.district || farm?.district), date, observedYield, expectedYield: round(expectedYield, 2), residual: round(residual, 2), anomalyScore, persistenceDays, status, reason, weatherContext: { temperature: weatherContext.temperature, humidity: weatherContext.humidity, rainfall: weatherContext.rainfall, source: weatherContext.status }, clientSubmissionId: clean(payload.clientSubmissionId), isDemo });
  return { record: doc.toObject(), duplicate: false, interpretation: 'Milk-yield anomaly is an early surveillance signal only; it is not a disease diagnosis.' };
};

module.exports = { recordMilk };
