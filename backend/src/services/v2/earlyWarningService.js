const HealthEvent = require('../../models/HealthEvent');
const EarlyWarning = require('../../models/EarlyWarning');
const MilkCollection = require('../../models/MilkCollection');
const { randomId, clean, round } = require('./domainUtils');

const mean = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const stdDev = (xs, avg = mean(xs)) => xs.length < 2 ? 0 : Math.sqrt(xs.reduce((s, x) => s + (x - avg) ** 2, 0) / xs.length);
const zScore = (value, history) => { const avg = mean(history); const sd = stdDev(history, avg); return sd > 0 ? (value - avg) / sd : value > avg ? 3 : 0; };
const ewma = (values, alpha = 0.35) => values.reduce((acc, x, i) => i === 0 ? x : alpha * x + (1 - alpha) * acc, 0);

const runReportWarning = async ({ geography = {}, days = 14, isDemo = false }) => {
  const since = new Date(Date.now() - Number(days) * 86400000);
  const match = { eventAt: { $gte: since }, caseId: { $ne: '' }, isDemo };
  for (const k of ['state', 'district', 'block', 'village']) if (clean(geography[k])) match[`geography.${k}`] = clean(geography[k]);
  const events = await HealthEvent.find(match).select('caseId eventAt eventType').lean();
  const daily = new Map();
  events.forEach((e) => { const key = new Date(e.eventAt).toISOString().slice(0, 10); if (!daily.has(key)) daily.set(key, new Set()); daily.get(key).add(e.caseId); });
  const values = [...daily.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, set]) => set.size);
  if (values.length < 3) return { generated: false, reason: 'Insufficient historical daily data.', metrics: { observedDays: values.length } };
  const current = values[values.length - 1];
  const history = values.slice(0, -1);
  const z = zScore(current, history);
  const movingAverage = mean(history.slice(-7));
  const growthRate = movingAverage > 0 ? (current - movingAverage) / movingAverage : current > 0 ? 1 : 0;
  const e = ewma(values);
  const triggered = z >= 2 || growthRate >= 0.5 || current >= Math.max(3, movingAverage * 1.5);
  if (!triggered) return { generated: false, metrics: { current, movingAverage: round(movingAverage, 2), zScore: round(z, 2), ewma: round(e, 2), growthRate: round(growthRate, 3) } };
  const reasons = [];
  if (z >= 2) reasons.push(`daily unique-case count z-score is ${round(z, 2)}`);
  if (growthRate >= 0.5) reasons.push(`daily case count is ${round(growthRate * 100, 0)}% above recent moving average`);
  const doc = await EarlyWarning.create({ warningId: randomId('EW'), type: 'REPORT_VOLUME_ANOMALY', level: z >= 3 || growthRate >= 1 ? 'HIGH' : 'MEDIUM', geography, metrics: { current, movingAverage: round(movingAverage, 2), zScore: round(z, 2), ewma: round(e, 2), growthRate: round(growthRate, 3) }, reasons, investigationRecommended: true, isDemo });
  return { generated: true, warning: doc.toObject() };
};

module.exports = { mean, stdDev, zScore, ewma, runReportWarning };
