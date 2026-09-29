const mongoose = require('mongoose');
const Animal = require('../../models/Animal');
const RoleRecord = require('../../models/RoleRecord');
const Farm = require('../../models/Farm');
const { clean } = require('./domainUtils');

const identifiersFromLegacy = (record) => {
  const d = record?.data || {};
  return {
    animalId: clean(d.animalId || d.id || d.tagId || d.tagNumber || d.billaNumber || record?._id),
    tagNumber: clean(d.tagNumber || d.billaNumber || d.tagId),
    species: clean(d.species || d.category || d.groupCategory || 'Livestock'),
    name: clean(d.name || d.animalName),
    breed: clean(d.breed),
    age: d.age ?? null,
    sex: clean(d.sex || d.gender || 'Unknown'),
    healthStatus: clean(d.healthStatus || 'Healthy'),
    vaccinationStatus: clean(d.vaccinationStatus || 'Not Vaccinated'),
  };
};

const findLegacyRecord = async (ownerId, candidate) => {
  const text = clean(candidate);
  if (!text) return null;
  const clauses = [
    { 'data.animalId': text }, { 'data.id': text }, { 'data.tagId': text }, { 'data.tagNumber': text }, { 'data.billaNumber': text }, { 'data._recordId': text },
  ];
  if (mongoose.isValidObjectId(text)) clauses.unshift({ _id: text });
  return RoleRecord.findOne({ owner: ownerId, collection: 'livestock', $or: clauses });
};

const resolveAnimal = async (ownerId, candidate) => {
  const text = clean(candidate);
  if (!text) return null;
  const clauses = [{ animalId: text }, { tagNumber: text }];
  if (mongoose.isValidObjectId(text)) clauses.unshift({ _id: text });
  const canonical = await Animal.findOne({ owner: ownerId, $or: clauses });
  if (canonical) {
    return {
      source: 'Animal', document: canonical, _id: canonical._id, animalId: canonical.animalId,
      tagNumber: canonical.tagNumber, species: canonical.species, name: canonical.name, breed: canonical.breed,
      age: canonical.age, sex: canonical.sex, healthStatus: canonical.healthStatus, vaccinationStatus: canonical.vaccinationStatus,
      farm: canonical.farm, deviceIds: canonical.deviceIds || [], isDemo: Boolean(canonical.isDemo), raw: canonical.toObject(),
    };
  }
  const legacy = await findLegacyRecord(ownerId, text);
  if (!legacy) return null;
  const n = identifiersFromLegacy(legacy);
  const farm = await Farm.findOne({ owner: ownerId, status: 'active' }).sort({ createdAt: 1 });
  return {
    source: 'RoleRecord', document: legacy, _id: legacy._id, ...n, farm: farm?._id || null,
    deviceIds: Array.isArray(legacy.data?.deviceIds) ? legacy.data.deviceIds : [], isDemo: Boolean(legacy.data?.isDemo), raw: legacy.data || {},
  };
};

const registerDevice = async (resolved, deviceId) => {
  if (!resolved?.document || !clean(deviceId)) return;
  const next = [...new Set([...(resolved.deviceIds || []), clean(deviceId)])];
  if (resolved.source === 'Animal') {
    resolved.document.deviceIds = next;
    await resolved.document.save();
  } else {
    resolved.document.data = { ...(resolved.document.data || {}), deviceIds: next, updatedAt: new Date().toISOString() };
    await resolved.document.save();
  }
  resolved.deviceIds = next;
};

const legacyAnimalIds = async (query = {}) => {
  const rows = await RoleRecord.find({ collection: 'livestock', ...query }).select('data').limit(1000).lean();
  return rows.map((r) => identifiersFromLegacy(r).animalId).filter(Boolean);
};

const peerAnimalIds = async ({ ownerId, farmId, species, isDemo = false } = {}) => {
  const canonicalQuery = { status: 'active', isDemo };
  if (farmId) canonicalQuery.farm = farmId;
  if (species) canonicalQuery.species = species;
  if (ownerId) canonicalQuery.owner = ownerId;
  const canonical = await Animal.find(canonicalQuery).select('animalId').limit(1000).lean();
  const legacyQuery = {};
  if (ownerId) legacyQuery.owner = ownerId;
  const rows = await RoleRecord.find({ collection: 'livestock', ...legacyQuery }).select('data').limit(1000).lean();
  const legacy = rows.filter((r) => !species || clean(r.data?.species || r.data?.category).toLowerCase() === clean(species).toLowerCase()).map((r) => identifiersFromLegacy(r).animalId).filter(Boolean);
  return [...new Set([...canonical.map((a) => a.animalId).filter(Boolean), ...legacy])];
};

module.exports = { resolveAnimal, registerDevice, peerAnimalIds, findLegacyRecord, identifiersFromLegacy };
