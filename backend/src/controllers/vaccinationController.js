const mongoose = require('mongoose');
const Vaccination = require('../models/Vaccination');
const Farm = require('../models/Farm');
const RoleRecord = require('../models/RoleRecord');
const { writeAudit, writeNotification } = require('../services/integrationService');

const clean = (value, fallback = '') => String(value ?? fallback).trim();
const validDate = (value) => value && !Number.isNaN(new Date(value).getTime());

const getStatus = (nextDueDate) => {
  if (!nextDueDate) return 'Up to Date';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(nextDueDate);
  due.setHours(0, 0, 0, 0);
  const days = Math.ceil((due - today) / 86400000);
  if (days < 0) return 'Overdue';
  if (days <= 30) return 'Due Soon';
  return 'Up to Date';
};

const serialize = (doc) => {
  const item = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(item._id),
    _recordId: String(item._id),
    animalRecordId: item.animalRecordId,
    animalId: item.animalId,
    tagNumber: item.tagNumber,
    animalName: item.animalName,
    name: item.animalName,
    species: item.species,
    category: item.species,
    breed: item.breed,
    age: item.age,
    gender: item.gender,
    vaccineName: item.vaccineName,
    date: item.date ? new Date(item.date).toISOString().slice(0, 10) : '',
    nextDueDate: item.nextDueDate ? new Date(item.nextDueDate).toISOString().slice(0, 10) : '',
    dose: item.dose,
    route: item.route,
    batchNumber: item.batchNumber,
    administeredBy: item.administeredBy,
    notes: item.notes,
    status: getStatus(item.nextDueDate),
    recordedAt: item.createdAt,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

const resolveAnimal = async (ownerId, body) => {
  const requested = clean(body.animalRecordId || body.animalId);
  const tag = clean(body.tagNumber || body.tagId);
  const records = await RoleRecord.find({ owner: ownerId, collection: 'livestock' }).sort({ createdAt: -1 }).lean();

  const match = records.find((record) => {
    const data = record.data || {};
    const idValues = [String(record._id), data._recordId, data.id, data.animalId].filter(Boolean).map(String);
    const tagValues = [data.billaNumber, data.tagNumber, data.tagId].filter(Boolean).map(String);
    return (requested && idValues.includes(requested)) || (tag && tagValues.includes(tag));
  });

  if (!match) {
    const error = new Error('Selected livestock was not found in your registered livestock.');
    error.statusCode = 404;
    throw error;
  }

  const data = match.data || {};
  return {
    recordId: String(match._id),
    animalId: clean(data.animalId || data.id || match._id),
    tagNumber: clean(data.billaNumber || data.tagNumber || data.tagId),
    animalName: clean(data.name),
    species: clean(data.category || data.species, 'Livestock'),
    breed: clean(data.breed),
    age: data.age == null ? '' : String(data.age),
    gender: clean(data.gender || data.sex, 'Unknown'),
  };
};

const resolveFarm = async (ownerId, farmId) => {
  if (farmId && mongoose.isValidObjectId(farmId)) {
    return Farm.findOne({ _id: farmId, owner: ownerId, status: 'active' }).lean();
  }
  return Farm.findOne({ owner: ownerId, status: 'active' }).sort({ createdAt: 1 }).lean();
};

const listVaccinations = async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.animalRecordId) filter.animalRecordId = clean(req.query.animalRecordId);
    if (req.query.species) filter.species = clean(req.query.species);

    const records = await Vaccination.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    return res.json({ success: true, message: 'Vaccination records fetched successfully.', data: { items: records.map(serialize) } });
  } catch (error) { next(error); }
};

const getVaccinationSummary = async (req, res, next) => {
  try {
    const records = await Vaccination.find({ owner: req.user._id }).lean();
    const statuses = records.map((r) => getStatus(r.nextDueDate));
    return res.json({
      success: true,
      data: {
        totalRecords: records.length,
        vaccinatedAnimals: new Set(records.map((r) => r.animalRecordId)).size,
        dueSoon: statuses.filter((s) => s === 'Due Soon').length,
        overdue: statuses.filter((s) => s === 'Overdue').length,
        upToDate: statuses.filter((s) => s === 'Up to Date').length,
      },
    });
  } catch (error) { next(error); }
};

const createVaccination = async (req, res, next) => {
  try {
    const body = req.body || {};
    const vaccineName = clean(body.vaccineName);
    if (!vaccineName) return res.status(400).json({ success: false, message: 'Vaccine name is required.' });
    if (!validDate(body.date)) return res.status(400).json({ success: false, message: 'A valid vaccination date is required.' });
    if (body.nextDueDate && !validDate(body.nextDueDate)) return res.status(400).json({ success: false, message: 'Next due date is invalid.' });

    const animal = await resolveAnimal(req.user._id, body);
    const farm = await resolveFarm(req.user._id, body.farmId);

    if (new Date(body.date) > new Date()) {
      return res.status(400).json({ success: false, message: 'Vaccination date cannot be in the future.' });
    }
    if (body.nextDueDate && new Date(body.nextDueDate) < new Date(body.date)) {
      return res.status(400).json({ success: false, message: 'Next due date cannot be before the vaccination date.' });
    }

    const record = await Vaccination.create({
      owner: req.user._id,
      farm: farm?._id || null,
      animalRecordId: animal.recordId,
      animalId: animal.animalId,
      tagNumber: animal.tagNumber,
      animalName: animal.animalName,
      species: animal.species,
      breed: animal.breed,
      age: animal.age,
      gender: animal.gender,
      vaccineName,
      date: new Date(body.date),
      nextDueDate: body.nextDueDate ? new Date(body.nextDueDate) : null,
      dose: clean(body.dose),
      route: clean(body.route),
      batchNumber: clean(body.batchNumber),
      administeredBy: clean(body.administeredBy),
      notes: clean(body.notes),
    });

    await Promise.all([
      writeAudit(req.user, 'VACCINATION_RECORDED', { vaccinationId: String(record._id), animalId: record.animalId, vaccineName: record.vaccineName, nextDueDate: record.nextDueDate }, 'Vaccination'),
      record.nextDueDate ? writeNotification(req.user, { notificationKey: `vaccination-due:${record._id}`, title: 'Vaccination follow-up scheduled', message: `${record.vaccineName} next due date has been recorded.`, type: 'Vaccination Due', priority: 'Info', relatedTo: String(record._id) }) : Promise.resolve(null),
    ]);

    return res.status(201).json({ success: true, message: 'Vaccination recorded successfully.', data: { item: serialize(record) } });
  } catch (error) { next(error); }
};

const getVaccination = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid vaccination ID.' });
    const record = await Vaccination.findOne({ _id: req.params.id, owner: req.user._id });
    if (!record) return res.status(404).json({ success: false, message: 'Vaccination record not found.' });
    return res.json({ success: true, data: { item: serialize(record) } });
  } catch (error) { next(error); }
};

const deleteVaccination = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid vaccination ID.' });
    const deleted = await Vaccination.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Vaccination record not found.' });
    await writeAudit(req.user, 'VACCINATION_DELETED', { vaccinationId: String(deleted._id), animalId: deleted.animalId, vaccineName: deleted.vaccineName }, 'Vaccination');
    return res.json({ success: true, message: 'Vaccination record deleted successfully.' });
  } catch (error) { next(error); }
};

module.exports = { listVaccinations, getVaccinationSummary, createVaccination, getVaccination, deleteVaccination };
