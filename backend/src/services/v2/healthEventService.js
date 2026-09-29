const mongoose = require('mongoose');
const HealthEvent = require('../../models/HealthEvent');
const Farm = require('../../models/Farm');
const { randomId, clean, normalizeSymptoms, geoFrom } = require('./domainUtils');
const { resolveAnimal: resolveAnimalUnified } = require('./animalResolver');

const resolveAnimal = resolveAnimalUnified;

const createHealthEvent = async ({
  ownerId,
  actor,
  caseId = '',
  animalId = '',
  farmId = '',
  eventType,
  sourceChannel = 'WEB',
  symptoms = [],
  severity = '',
  status = 'RECORDED',
  payload = {},
  location = {},
  clientSubmissionId = '',
  eventAt = new Date(),
  isDemo = false,
  demoRunId = '',
}) => {
  if (!ownerId) throw Object.assign(new Error('ownerId is required.'), { statusCode: 400 });
  if (!clean(eventType)) throw Object.assign(new Error('eventType is required.'), { statusCode: 400 });

  if (clientSubmissionId) {
    const existing = await HealthEvent.findOne({ owner: ownerId, clientSubmissionId }).lean();
    if (existing) return { event: existing, duplicate: true };
  }

  const animal = await resolveAnimal(ownerId, animalId);
  let farm = null;
  if (farmId && mongoose.isValidObjectId(farmId)) farm = await Farm.findOne({ _id: farmId, owner: ownerId }).lean();
  if (!farm && animal?.farm) farm = await Farm.findById(animal.farm).lean();

  const geo = geoFrom({ ...(farm || {}), ...(location || {}) });
  const doc = await HealthEvent.create({
    eventId: randomId('EVT'),
    owner: ownerId,
    farm: farm?._id || null,
    farmId: clean(farm?._id || farmId),
    animal: animal?._id || null,
    animalId: clean(animal?.animalId || animalId),
    caseId: clean(caseId),
    eventType: clean(eventType).toUpperCase(),
    sourceChannel: clean(sourceChannel || 'WEB').toUpperCase(),
    symptoms: normalizeSymptoms(symptoms),
    severity: clean(severity).toUpperCase(),
    status: clean(status || 'RECORDED').toUpperCase(),
    payload: payload && typeof payload === 'object' ? payload : {},
    actor: actor?._id || null,
    actorRole: clean(actor?.role),
    ...(geo.point ? { location: geo.point } : {}),
    geography: { state: geo.state, district: geo.district, block: geo.block, village: geo.village },
    clientSubmissionId: clean(clientSubmissionId),
    eventAt: new Date(eventAt),
    isDemo: Boolean(isDemo),
    demoRunId: clean(demoRunId),
  });
  return { event: doc.toObject(), duplicate: false };
};

const listHealthEvents = async ({ ownerId, animalId, caseId, limit = 100, isDemo }) => {
  const query = {};
  if (ownerId) query.owner = ownerId;
  if (animalId) query.animalId = clean(animalId);
  if (caseId) query.caseId = clean(caseId);
  if (typeof isDemo === 'boolean') query.isDemo = isDemo;
  return HealthEvent.find(query).sort({ eventAt: -1 }).limit(Math.min(Number(limit) || 100, 500)).lean();
};

module.exports = { createHealthEvent, listHealthEvents, resolveAnimal };
