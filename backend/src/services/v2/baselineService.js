const Telemetry = require('../../models/Telemetry');
const Baseline = require('../../models/Baseline');
const config = require('../../config/jeevraksha2');
const { round, isFiniteNumber } = require('./domainUtils');
const { resolveAnimal, peerAnimalIds } = require('./animalResolver');

const SIGNALS = Object.freeze({
  temperature: 'temperature',
  heartRate: 'heartRate',
  movement: 'movement',
  activity: 'activity',
  rumination: 'rumination',
  feeding: 'feeding',
});

const DEFAULTS = Object.freeze({
  Cattle: { temperature: 38.5, heartRate: 65, movement: 60, activity: 60, rumination: 55, feeding: 55 },
  Buffalo: { temperature: 38.3, heartRate: 60, movement: 55, activity: 55, rumination: 50, feeding: 55 },
  Goat: { temperature: 39.0, heartRate: 90, movement: 65, activity: 65, rumination: 55, feeding: 60 },
  Sheep: { temperature: 39.0, heartRate: 80, movement: 60, activity: 60, rumination: 55, feeding: 60 },
  Pig: { temperature: 39.0, heartRate: 75, movement: 55, activity: 55, rumination: null, feeding: 60 },
  Chicken: { temperature: 41.0, heartRate: 250, movement: 60, activity: 60, rumination: null, feeding: 60 },
  Poultry: { temperature: 41.0, heartRate: 250, movement: 60, activity: 60, rumination: null, feeding: 60 },
  Livestock: { temperature: 38.8, heartRate: 75, movement: 60, activity: 60, rumination: 50, feeding: 60 },
});

const mean = (values) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const stdDev = (values, avg = mean(values)) => {
  if (values.length < 2 || avg == null) return 0;
  return Math.sqrt(values.reduce((sum, value) => sum + ((value - avg) ** 2), 0) / values.length);
};

const computeStats = (input = []) => {
  const values = input.map(Number).filter(Number.isFinite);
  if (!values.length) return { mean: null, median: null, stdDev: null, min: null, max: null, count: 0 };
  const avg = mean(values);
  return {
    mean: round(avg, 3),
    median: round(median(values), 3),
    stdDev: round(stdDev(values, avg), 3),
    min: round(Math.min(...values), 3),
    max: round(Math.max(...values), 3),
    count: values.length,
  };
};

const describeDeviation = (signal, latest, stats) => {
  if (!isFiniteNumber(latest) || !isFiniteNumber(stats?.mean)) return null;
  const value = Number(latest);
  const base = Number(stats.mean);
  const delta = value - base;
  const percentageChange = base === 0 ? null : (delta / Math.abs(base)) * 100;
  const zScore = stats.stdDev && Number(stats.stdDev) > 0 ? delta / Number(stats.stdDev) : null;
  return {
    signal,
    latest: round(value, 3),
    baseline: round(base, 3),
    deviation: round(delta, 3),
    percentageChange: percentageChange == null ? null : round(percentageChange, 1),
    zScore: zScore == null ? null : round(zScore, 2),
    direction: delta > 0 ? 'ABOVE' : delta < 0 ? 'BELOW' : 'UNCHANGED',
  };
};

const valuesFor = (rows, signal) => rows.map((row) => row?.[signal]).filter(isFiniteNumber).map(Number);
const trendFor = (rows, signal) => {
  const values = rows.map((row) => row?.[signal]).filter(isFiniteNumber).map(Number);
  if (values.length < 2) return { direction: 'INSUFFICIENT_DATA', change: null, sampleCount: values.length };
  const change = values[values.length - 1] - values[0];
  const tolerance = Math.max(0.001, Math.abs(values[0]) * 0.01);
  return { direction: Math.abs(change) <= tolerance ? 'STABLE' : change > 0 ? 'INCREASING' : 'DECREASING', change: round(change, 3), sampleCount: values.length };
};


const telemetryWindow = async ({ ownerId, animalId, days, isDemo = false }) => {
  const since = new Date(Date.now() - days * 86400000);
  return Telemetry.find({ owner: ownerId, animalId: String(animalId), timestamp: { $gte: since }, isDemo }).sort({ timestamp: 1 }).lean();
};

const computeBaseline = async ({ ownerId, animalId, signal, windowDays = config.baselineWindowDays, isDemo = false }) => {
  if (!SIGNALS[signal]) throw Object.assign(new Error(`Unsupported baseline signal: ${signal}`), { statusCode: 400 });
  const animal = await resolveAnimal(ownerId, animalId);
  const canonicalAnimalId = animal?.animalId || String(animalId);
  const ownRows = await telemetryWindow({ ownerId, animalId: canonicalAnimalId, days: windowDays, isDemo });
  let values = valuesFor(ownRows, signal);
  let sourceLevel = 'ANIMAL';
  let metadata = {};

  if (values.length < config.minimumBaselineSamples && animal?.farm) {
    const ids = await peerAnimalIds({ ownerId, farmId: animal.farm, isDemo });
    const since = new Date(Date.now() - windowDays * 86400000);
    const peerRows = ids.length ? await Telemetry.find({ owner: ownerId, animalId: { $in: ids }, timestamp: { $gte: since }, isDemo }).lean() : [];
    const peerValues = valuesFor(peerRows, signal);
    if (peerValues.length >= config.minimumBaselineSamples) {
      values = peerValues;
      sourceLevel = 'FARM';
      metadata = { peerAnimalCount: ids.length };
    }
  }

  if (values.length < config.minimumBaselineSamples && animal?.species) {
    const ids = await peerAnimalIds({ species: animal.species, isDemo });
    const since = new Date(Date.now() - windowDays * 86400000);
    const speciesRows = ids.length ? await Telemetry.find({ animalId: { $in: ids }, timestamp: { $gte: since }, isDemo }).limit(5000).lean() : [];
    const speciesValues = valuesFor(speciesRows, signal);
    if (speciesValues.length >= config.minimumBaselineSamples) {
      values = speciesValues;
      sourceLevel = 'SPECIES';
      metadata = { species: animal.species, peerAnimalCount: ids.length };
    }
  }

  if (values.length < config.minimumBaselineSamples) {
    const species = animal?.species || 'Livestock';
    const fallback = DEFAULTS[species]?.[signal] ?? DEFAULTS.Livestock[signal];
    values = isFiniteNumber(fallback) ? [Number(fallback)] : [];
    sourceLevel = 'DEFAULT';
    metadata = { species, insufficientHistoricalData: true, minimumSamples: config.minimumBaselineSamples, referenceOnly: true };
  }

  const stats = computeStats(values);
  const baseline = await Baseline.findOneAndUpdate(
    { owner: ownerId, animalId: canonicalAnimalId, signal, windowDays, isDemo },
    { $set: { owner: ownerId, animal: animal?.source === 'Animal' ? animal?._id : null, animalId: canonicalAnimalId, signal, windowDays, sourceLevel, stats, asOf: new Date(), metadata, isDemo } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  const latest = ownRows.length ? ownRows[ownRows.length - 1]?.[signal] : null;
  const dataSufficient = sourceLevel !== 'DEFAULT' && stats.count >= config.minimumBaselineSamples;
  const confidence = sourceLevel === 'ANIMAL' ? 1 : sourceLevel === 'FARM' ? 0.7 : sourceLevel === 'SPECIES' ? 0.55 : 0;
  return {
    ...baseline,
    dataSufficient,
    confidence,
    confidenceState: dataSufficient ? (confidence >= 0.75 ? 'HIGH' : 'MEDIUM') : 'INCONCLUSIVE',
    trend: trendFor(ownRows, signal),
    // A DEFAULT value is an informational reference only. It is never used
    // to manufacture an abnormal deviation when historical data is missing.
    deviation: dataSufficient ? describeDeviation(signal, latest, stats) : null,
    reference: sourceLevel === 'DEFAULT' ? { value: stats.mean, source: 'SPECIES_REFERENCE', diagnosticUse: false } : null,
  };
};

const computeAllBaselines = async ({ ownerId, animalId, windowDays = config.baselineWindowDays, isDemo = false }) => {
  const results = {};
  for (const signal of Object.keys(SIGNALS)) {
    results[signal] = await computeBaseline({ ownerId, animalId, signal, windowDays, isDemo });
  }
  return results;
};

module.exports = { SIGNALS, DEFAULTS, computeStats, describeDeviation, trendFor, computeBaseline, computeAllBaselines };
