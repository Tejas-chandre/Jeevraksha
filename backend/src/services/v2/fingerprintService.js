const Farm = require('../../models/Farm');
const Vaccination = require('../../models/Vaccination');
const HealthEvent = require('../../models/HealthEvent');
const Telemetry = require('../../models/Telemetry');
const RiskResult = require('../../models/RiskResult');
const Treatment = require('../../models/Treatment');
const Case = require('../../models/Case');
const MilkCollection = require('../../models/MilkCollection');
const RoleRecord = require('../../models/RoleRecord');
const { computeAllBaselines } = require('./baselineService');
const { clean } = require('./domainUtils');
const { resolveAnimal } = require('./animalResolver');

const getFingerprint = async ({ ownerId, animalId, includeBaselines = true, isDemo = false }) => {
  const animal = await resolveAnimal(ownerId, animalId);
  if (!animal) throw Object.assign(new Error('Animal not found.'), { statusCode: 404, code: 'ANIMAL_NOT_FOUND' });
  const canonical = animal.animalId;
  const farm = animal.farm
    ? await Farm.findOne({ _id: animal.farm, owner: ownerId }).lean()
    : await Farm.findOne({ owner: ownerId, status: 'active' }).sort({ createdAt: 1 }).lean();

  const [vaccinations, events, telemetry, risks, treatments, cases, legacyTreatments, milk] = await Promise.all([
    Vaccination.find({ owner: ownerId, $or: [{ animalId: canonical }, { animalRecordId: String(animal._id) }] }).sort({ date: -1 }).limit(50).lean(),
    HealthEvent.find({ owner: ownerId, animalId: canonical, isDemo }).sort({ eventAt: -1 }).limit(100).lean(),
    Telemetry.find({ owner: ownerId, animalId: canonical, isDemo }).sort({ timestamp: -1 }).limit(30).lean(),
    RiskResult.find({ owner: ownerId, animalId: canonical, isDemo }).sort({ createdAt: -1 }).limit(20).lean(),
    Treatment.find({ owner: ownerId, animalId: canonical, isDemo }).sort({ startedAt: -1 }).limit(25).lean(),
    Case.find({ owner: ownerId, animalIds: canonical, isDemo }).sort({ createdAt: -1 }).limit(25).lean(),
    RoleRecord.find({ owner: ownerId, collection: { $in: ['treatments', 'amu_records'] }, $or: [{ 'data.animalId': canonical }, { 'data.animalRecordId': String(animal._id) }] }).sort({ createdAt: -1 }).limit(25).lean(),
    farm?._id ? MilkCollection.find({ owner: ownerId, $or: [{ farm: farm._id }, { farmId: { $in: [String(farm._id), clean(farm.farmId)] } }], isDemo }).sort({ date: -1 }).limit(14).lean() : [],
  ]);

  const baselines = includeBaselines ? await computeAllBaselines({ ownerId, animalId: canonical, isDemo }) : {};
  const now = Date.now();
  const vaccinationGaps = vaccinations
    .filter((v) => v.nextDueDate && new Date(v.nextDueDate).getTime() < now)
    .map((v) => ({ vaccineName: v.vaccineName, dueDate: v.nextDueDate }));
  const latestRisk = risks[0] || null;
  const latestTelemetry = telemetry[0] || null;
  const deviations = Object.values(baselines).filter((b) => b?.dataSufficient).map((b) => b?.deviation).filter(Boolean);
  const canonicalTreatments = treatments.map((t) => ({ ...t, source: 'Treatment' }));
  const legacyOnly = legacyTreatments
    .filter((r) => !treatments.some((t) => String(t.sourceRecordId || '') === String(r._id)))
    .map((r) => ({ ...(r.data || {}), source: 'LegacyRoleRecord', legacyRecordId: String(r._id) }));

  return {
    generatedAt: new Date().toISOString(),
    animal: {
      id: animal._id,
      animalId: canonical,
      tagNumber: animal.tagNumber,
      name: animal.name,
      species: animal.species,
      breed: animal.breed,
      age: animal.age,
      sex: animal.sex,
      healthStatus: animal.healthStatus,
      vaccinationStatus: animal.vaccinationStatus,
      farm: farm ? { id: farm._id, name: farm.farmName, village: farm.village, block: farm.block, district: farm.district, state: farm.state } : null,
    },
    currentHealthState: latestRisk?.priority || animal.healthStatus || 'UNKNOWN',
    recentDeviations: deviations,
    vaccinationGaps,
    vaccinations,
    priorCases: cases.map((c) => ({
      caseId: c.caseId, status: c.status, priority: c.priority, source: c.source,
      symptoms: c.symptoms || [], mortalityCount: c.mortalityCount || 0, createdAt: c.createdAt, updatedAt: c.updatedAt,
    })),
    recentTreatments: [...canonicalTreatments, ...legacyOnly].slice(0, 25),
    recentHealthEvents: events,
    recentSignals: telemetry,
    latestTelemetry,
    riskHistory: risks,
    baselines,
    milkContext: milk.map((m) => ({ date: m.date, observedYield: m.observedYield, expectedYield: m.expectedYield, residual: m.residual, anomalyScore: m.anomalyScore, status: m.status, reason: m.reason })),
    mortalityHistory: cases.filter((c) => c.source === 'MORTALITY').map((c) => ({ caseId: c.caseId, mortalityCount: c.mortalityCount, createdAt: c.createdAt, status: c.status })),
    dataQuality: {
      hasTelemetry: telemetry.length > 0,
      hasSufficientBaseline: Object.values(baselines).some((b) => b?.dataSufficient),
      hasAnimalBaselines: Object.values(baselines).some((b) => b?.sourceLevel === 'ANIMAL' && b?.dataSufficient),
      hasVaccinationHistory: vaccinations.length > 0,
      caseCount: cases.length,
      treatmentCount: treatments.length,
      milkContextAvailable: milk.length > 0,
    },
  };
};

module.exports = { getFingerprint, resolveAnimal };
