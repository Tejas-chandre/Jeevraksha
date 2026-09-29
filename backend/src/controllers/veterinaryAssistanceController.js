const mongoose = require('mongoose');
const VeterinaryAssistanceRequest = require('../models/VeterinaryAssistanceRequest');
const RoleRecord = require('../models/RoleRecord');
const Farm = require('../models/Farm');
const User = require('../models/User');
const { normalizeRole, ROLES } = require('../utils/roles');
const { writeAudit, writeNotification } = require('../services/integrationService');

const clean = (value, fallback = '') => String(value ?? fallback).trim();
const VALID_TYPES = new Set(['Farm Visit', 'Tele-Consultation', 'Nearby Professional']);
const VALID_STATUSES = new Set(['Pending', 'Assigned', 'Accepted', 'In Progress', 'Completed', 'Cancelled', 'Rejected']);

const serialize = (doc) => {
  const item = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(item._id),
    _recordId: String(item._id),
    animalRecordId: item.animalRecordId,
    animalId: item.animalId,
    animalName: item.animalName,
    species: item.species,
    healthIssue: item.healthIssue,
    description: item.description,
    assistanceType: item.assistanceType,
    location: item.location || '',
    locationDetails: item.locationDetails || {},
    requestedDate: item.requestedDate ? new Date(item.requestedDate).toISOString().slice(0, 10) : '',
    preferredTime: item.preferredTime,
    assignedProfessional: item.assignedProfessional?.toString?.() || '',
    assignedProfessionalName: item.assignedProfessionalName,
    assignedProfessionalRole: item.assignedProfessionalRole,
    assignedProfessionalPhone: item.assignedProfessionalPhone,
    professionalRole: item.assignedProfessionalRole || (item.assistanceType === 'Tele-Consultation' ? 'Paraveterinary Worker' : 'Veterinarian'),
    status: item.status,
    notes: item.notes,
    emergency: Boolean(item.emergency),
    assignmentNote: item.assignmentNote,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
};

const resolveAnimal = async (ownerId, body) => {
  const requested = clean(body.animalRecordId || body.animalId);
  const tag = clean(body.tagNumber || body.tagId);
  if (!requested && !tag) return { recordId: '', animalId: 'General Herd', animalName: '', species: 'Livestock' };

  const records = await RoleRecord.find({ owner: ownerId, collection: 'livestock' }).sort({ createdAt: -1 }).lean();
  const match = records.find((record) => {
    const data = record.data || {};
    const ids = [String(record._id), data._recordId, data.id, data.animalId].filter(Boolean).map(String);
    const tags = [data.billaNumber, data.tagNumber, data.tagId].filter(Boolean).map(String);
    return (requested && ids.includes(requested)) || (tag && tags.includes(tag));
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
    animalName: clean(data.name),
    species: clean(data.category || data.species, 'Livestock'),
  };
};

const resolveFarm = async (ownerId, farmId) => {
  if (farmId && mongoose.isValidObjectId(farmId)) return Farm.findOne({ _id: farmId, owner: ownerId, status: 'active' }).lean();
  return Farm.findOne({ owner: ownerId, status: 'active' }).sort({ createdAt: 1 }).lean();
};

const profileOf = (user) => user?.profile || {};

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findProfessional = async (farmer, assistanceType, farm, requestedProfessionalId = '', locationOverrides = {}) => {
  const preferredRole = assistanceType === 'Tele-Consultation' ? ROLES.PARAVETERINARY : ROLES.VETERINARIAN;
  const alternateRole = preferredRole === ROLES.VETERINARIAN ? ROLES.PARAVETERINARY : ROLES.VETERINARIAN;
  const farmerProfile = profileOf(farmer);
  const state = clean(locationOverrides.state || farm?.state || farmerProfile.state).toLowerCase();
  const district = clean(locationOverrides.district || farm?.district || farmerProfile.district).toLowerCase();
  const taluka = clean(locationOverrides.taluka || locationOverrides.tehsil || locationOverrides.block || '').toLowerCase();
  const village = clean(locationOverrides.village || locationOverrides.villageArea || '').toLowerCase();

  const filter = {
    status: 'active',
    role: { $in: [preferredRole, alternateRole, preferredRole.toLowerCase(), alternateRole.toLowerCase()] },
  };

  if (state) filter['profile.state'] = new RegExp(`^${escapeRegex(state)}$`, 'i');
  if (district) filter['profile.district'] = new RegExp(`^${escapeRegex(district)}$`, 'i');
  if (taluka) filter.$or = [
    { 'profile.taluka': new RegExp(`^${escapeRegex(taluka)}$`, 'i') },
    { 'profile.tehsil': new RegExp(`^${escapeRegex(taluka)}$`, 'i') },
    { 'profile.block': new RegExp(`^${escapeRegex(taluka)}$`, 'i') },
  ];
  if (village) filter['profile.villageArea'] = new RegExp(`^${escapeRegex(village)}$`, 'i');

  const candidates = await User.find(filter).lean();

  if (requestedProfessionalId && mongoose.isValidObjectId(requestedProfessionalId)) {
    const selected = candidates.find((candidate) => String(candidate._id) === String(requestedProfessionalId));
    if (selected) return selected;
    const error = new Error('Selected veterinarian is not available in the requested location.');
    error.statusCode = 400;
    throw error;
  }

  const score = (candidate) => {
    const p = profileOf(candidate);
    const cState = clean(p.state).toLowerCase();
    const cDistrict = clean(p.district).toLowerCase();
    const cTaluka = clean(p.taluka || p.tehsil || p.block).toLowerCase();
    const cVillage = clean(p.villageArea || p.village).toLowerCase();
    const role = normalizeRole(candidate.role);
    let value = role === preferredRole ? 100 : 50;
    if (village && cVillage === village) value += 40;
    if (taluka && cTaluka === taluka) value += 30;
    if (district && cDistrict === district) value += 20;
    if (state && cState === state) value += 10;
    if (clean(p.availability, 'Available').toLowerCase() === 'available') value += 5;
    return value;
  };

  candidates.sort((a, b) => score(b) - score(a));
  return candidates[0] || null;
};

const createRequest = async (req, res, next) => {
  try {
    const body = req.body || {};
    const assistanceType = clean(body.assistanceType);
    const description = clean(body.description || body.problemDescription);
    const requestedProfessionalId = clean(body.requestedProfessionalId);
    let location = clean(body.location || (typeof body.locationPreference === 'string' ? body.locationPreference : '') || [body.village, body.district, body.state].filter(Boolean).join(', '));
    if (!VALID_TYPES.has(assistanceType)) return res.status(400).json({ success: false, message: 'Invalid assistance type.' });
    if (!description) return res.status(400).json({ success: false, message: 'Problem description is required.' });

    const animal = await resolveAnimal(req.user._id, body);
    const farm = await resolveFarm(req.user._id, body.farmId);
    if (!location) {
      const p = req.user?.profile || {};
      location = clean([farm?.farmName || p.farmName, farm?.village || p.village || p.villageArea, farm?.district || p.district, farm?.state || p.state].filter(Boolean).join(', ') || farm?.address || p.address);
    }
    if (!location) return res.status(400).json({ success: false, message: 'Location is required. Please specify where assistance is needed.' });
    if (body.requestedDate && Number.isNaN(new Date(body.requestedDate).getTime())) return res.status(400).json({ success: false, message: 'Preferred date is invalid.' });

    if (!mongoose.isValidObjectId(requestedProfessionalId)) {
      return res.status(400).json({ success: false, message: 'A valid veterinarian must be selected.' });
    }
    const veterinarian = await User.findOne({
      _id: requestedProfessionalId,
      role: { $in: ['Veterinarian', 'veterinarian'] },
      status: 'active',
    }).select('_id fullName mobile profile').lean();
    if (!veterinarian) {
      return res.status(400).json({ success: false, message: 'Selected veterinarian is not active or does not exist.' });
    }

    const record = await VeterinaryAssistanceRequest.create({
      owner: req.user._id,
      farm: farm?._id || null,
      animalRecordId: animal.recordId,
      animalId: animal.animalId,
      animalName: animal.animalName,
      species: animal.species,
      healthIssue: clean(body.healthIssue, 'General livestock health concern'),
      description,
      assistanceType,
      location,
      locationDetails: typeof body.locationDetails === 'object' && body.locationDetails !== null ? body.locationDetails : (typeof body.locationPreference === 'object' && body.locationPreference !== null ? body.locationPreference : {}),
      requestedDate: body.requestedDate ? new Date(body.requestedDate) : null,
      preferredTime: clean(body.preferredTime),
      notes: clean(body.notes || body.additionalNotes),
      status: 'Pending',
      assignedProfessional: veterinarian._id,
      assignedProfessionalName: veterinarian.fullName,
      assignedProfessionalRole: 'Veterinarian',
      assignedProfessionalPhone: veterinarian.mobile || '',
      assignmentNote: 'Sent to the selected active veterinarian.',
      emergency: false,
    });

    await Promise.all([
      writeAudit(req.user, 'VETERINARY_ASSISTANCE_REQUESTED', { requestId: String(record._id), assistanceType, animalId: record.animalId, assignedProfessional: record.assignedProfessional ? String(record.assignedProfessional) : '' }, 'Veterinary Assistance'),
      writeNotification(veterinarian, { notificationKey: `assistance:${record._id}`, title: 'New veterinary assistance request', message: `${req.user.fullName} requested ${assistanceType.toLowerCase()} assistance.`, type: 'Veterinary Assistance', priority: 'High', relatedTo: String(record._id) }),
    ]);
    return res.status(201).json({ success: true, message: 'Veterinary assistance request submitted successfully.', data: { item: serialize(record) } });
  } catch (error) { next(error); }
};

const listRequests = async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.status && VALID_STATUSES.has(req.query.status)) filter.status = req.query.status;
    const records = await VeterinaryAssistanceRequest.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: { items: records.map(serialize) } });
  } catch (error) { next(error); }
};

const getRequest = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid assistance request ID.' });
    const record = await VeterinaryAssistanceRequest.findOne({ _id: req.params.id, owner: req.user._id });
    if (!record) return res.status(404).json({ success: false, message: 'Assistance request not found.' });
    return res.json({ success: true, data: { item: serialize(record) } });
  } catch (error) { next(error); }
};

const cancelRequest = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid assistance request ID.' });
    const record = await VeterinaryAssistanceRequest.findOne({ _id: req.params.id, owner: req.user._id });
    if (!record) return res.status(404).json({ success: false, message: 'Assistance request not found.' });
    if (['Completed', 'Cancelled'].includes(record.status)) return res.status(409).json({ success: false, message: `Request is already ${record.status.toLowerCase()}.` });
    record.status = 'Cancelled';
    await record.save();
    await Promise.all([
      writeAudit(req.user, 'VETERINARY_ASSISTANCE_CANCELLED', { requestId: String(record._id) }, 'Veterinary Assistance'),
      record.assignedProfessional ? writeNotification(record.assignedProfessional, { notificationKey: `assistance-cancelled:${record._id}`, title: 'Assistance request cancelled', message: `Request ${record._id} was cancelled by the Farmer.`, type: 'Veterinary Assistance', priority: 'Info', relatedTo: String(record._id) }) : Promise.resolve(null),
    ]);
    return res.json({ success: true, message: 'Assistance request cancelled.', data: { item: serialize(record) } });
  } catch (error) { next(error); }
};

const triggerEmergency = async (req, res, next) => {
  try {
    const body = req.body || {};
    const animal = await resolveAnimal(req.user._id, body);
    const farm = await resolveFarm(req.user._id, body.farmId);
    const professional = await findProfessional(req.user, 'Farm Visit', farm);
    const p = req.user?.profile || {};
    const location = clean(body.location || [body.village, body.district, body.state].filter(Boolean).join(', ') || [farm?.village || p.village || p.villageArea, farm?.district || p.district, farm?.state || p.state].filter(Boolean).join(', ') || farm?.address || p.address || 'Emergency Site');
    const record = await VeterinaryAssistanceRequest.create({
      owner: req.user._id,
      farm: farm?._id || null,
      animalRecordId: animal.recordId,
      animalId: animal.animalId,
      animalName: animal.animalName,
      species: animal.species,
      healthIssue: clean(body.healthIssue, 'Emergency livestock case'),
      description: clean(body.description, 'Emergency veterinary assistance requested.'),
      assistanceType: 'Farm Visit',
      location,
      locationDetails: typeof body.locationDetails === 'object' && body.locationDetails !== null ? body.locationDetails : {},
      requestedDate: new Date(),
      preferredTime: 'Immediate / Emergency',
      notes: clean(body.notes),
      status: professional ? 'Assigned' : 'Pending',
      assignedProfessional: professional?._id || null,
      assignedProfessionalName: professional?.fullName || '',
      assignedProfessionalRole: professional ? normalizeRole(professional.role) : '',
      assignedProfessionalPhone: professional?.mobile || '',
      assignmentNote: professional ? 'Emergency request matched to the highest-priority active regional professional.' : 'Emergency request queued because no active matching professional was found.',
      emergency: true,
    });
    await Promise.all([
      writeAudit(req.user, 'EMERGENCY_VETERINARY_ASSISTANCE_REQUESTED', { requestId: String(record._id), animalId: record.animalId, assignedProfessional: record.assignedProfessional ? String(record.assignedProfessional) : '' }, 'Veterinary Assistance'),
      professional ? writeNotification(professional, { notificationKey: `emergency-assistance:${record._id}`, title: 'Urgent livestock assistance request', message: `${req.user.fullName} submitted an emergency livestock-health request.`, type: 'Urgent Animal Health Event', priority: 'Critical', relatedTo: String(record._id) }) : Promise.resolve(null),
    ]);
    return res.status(201).json({ success: true, message: professional ? 'Emergency request dispatched to a veterinary professional.' : 'Emergency request recorded and queued for veterinary support.', data: { item: serialize(record) } });
  } catch (error) { next(error); }
};

const listProfessionals = async (req, res, next) => {
  try {
    const farm = await resolveFarm(req.user._id);
    const farmerProfile = profileOf(req.user);
    const state = clean(req.query.state || farm?.state || farmerProfile.state).toLowerCase();
    const district = clean(req.query.district || farm?.district || farmerProfile.district).toLowerCase();
    const taluka = clean(req.query.taluka || req.query.tehsil || req.query.block).toLowerCase();
    const village = clean(req.query.village || req.query.villageArea || '').toLowerCase();
    const requestedRole = normalizeRole(req.query.role || ROLES.VETERINARIAN);
    const roles = requestedRole === ROLES.PARAVETERINARY
      ? [ROLES.PARAVETERINARY, 'paraveterinary_worker', 'paraveterinary']
      : [ROLES.VETERINARIAN, 'veterinarian'];

    const filter = { status: 'active', role: { $in: roles } };
    if (state) filter['profile.state'] = new RegExp(`^${escapeRegex(state)}$`, 'i');
    if (district) filter['profile.district'] = new RegExp(`^${escapeRegex(district)}$`, 'i');
    if (taluka) filter.$or = [
      { 'profile.taluka': new RegExp(`^${escapeRegex(taluka)}$`, 'i') },
      { 'profile.tehsil': new RegExp(`^${escapeRegex(taluka)}$`, 'i') },
      { 'profile.block': new RegExp(`^${escapeRegex(taluka)}$`, 'i') },
    ];
    if (village) filter['profile.villageArea'] = new RegExp(`^${escapeRegex(village)}$`, 'i');

    const users = await User.find(filter).lean();
    const result = users.map((user) => {
      const p = profileOf(user);
      const sameDistrict = district && clean(p.district).toLowerCase() === district;
      const sameState = state && clean(p.state).toLowerCase() === state;
      const sameTaluka = taluka && clean(p.taluka || p.tehsil || p.block).toLowerCase() === taluka;
      const sameVillage = village && clean(p.villageArea || p.village).toLowerCase() === village;
      return {
        id: String(user._id),
        name: user.fullName,
        role: normalizeRole(user.role),
        phone: user.mobile,
        qualification: p.qualification || '',
        registrationNumber: p.regNumber || '',
        specialization: p.specialization || '',
        institution: p.hospitalClinic || p.clinic || p.villageArea || p.authorityName || 'JeevRaksha Veterinary Network',
        location: [p.villageArea || p.village, p.taluka || p.tehsil || p.block, p.district, p.state].filter(Boolean).join(', '),
        village: p.village || p.villageArea || '',
        villageArea: p.villageArea || p.village || '',
        taluka: p.taluka || p.tehsil || p.block || '',
        block: p.block || p.taluka || p.tehsil || '',
        district: p.district || '',
        state: p.state || '',
        availability: clean(p.availability, 'Available'),
        sameVillage: Boolean(sameVillage),
        sameTaluka: Boolean(sameTaluka),
        sameDistrict: Boolean(sameDistrict),
        sameState: Boolean(sameState),
        distance: sameVillage ? 'Same village/area' : sameTaluka ? 'Same taluka/block' : sameDistrict ? 'Same district' : 'Same state',
      };
    }).sort((a, b) => Number(b.sameVillage) - Number(a.sameVillage) || Number(b.sameTaluka) - Number(a.sameTaluka) || Number(b.sameDistrict) - Number(a.sameDistrict) || a.name.localeCompare(b.name));

    return res.json({ success: true, data: { items: result } });
  } catch (error) { next(error); }
};

const assignPrivateVet = async (req, res, next) => {
  try {
    const { veterinarianId, vetId } = req.body || {};
    const targetId = clean(veterinarianId || vetId);
    if (!mongoose.isValidObjectId(targetId)) {
      return res.status(400).json({ success: false, message: 'Valid veterinarianId is required.' });
    }

    const vet = await User.findOne({
      _id: targetId,
      role: { $in: ['Veterinarian', 'veterinarian'] },
      status: 'active',
    }).select('_id fullName mobile email profile role').lean();

    if (!vet) {
      return res.status(404).json({ success: false, message: 'Active veterinarian not found.' });
    }

    const farmer = await User.findById(req.user._id);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });

    const current = Array.isArray(farmer.profile?.assignedVeterinarianIds)
      ? farmer.profile.assignedVeterinarianIds.map(String)
      : [];

    if (!current.includes(String(vet._id))) {
      current.push(String(vet._id));
    }

    farmer.profile = {
      ...(farmer.profile || {}),
      assignedVeterinarianIds: [...new Set(current)],
      assignedVeterinarianId: String(vet._id),
      assignedVeterinarianName: vet.fullName,
      assignedVeterinarianPhone: vet.mobile || '',
      assignedVeterinarianClinic: vet.profile?.hospitalClinic || vet.profile?.clinic || '',
    };
    await farmer.save();

    await Promise.all([
      writeAudit(req.user, 'PRIVATE_VETERINARIAN_ASSIGNED', { farmerId: String(farmer._id), veterinarianId: String(vet._id) }, 'Veterinary Assistance'),
      writeNotification(vet, {
        notificationKey: `private-vet-assigned:${farmer._id}:${vet._id}`,
        title: 'Selected as private veterinarian',
        message: `${farmer.fullName} has designated you as their primary private veterinarian.`,
        type: 'Veterinarian Assigned',
        priority: 'High',
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: `${vet.fullName} is now assigned as your private veterinarian.`,
      data: {
        veterinarianId: String(vet._id),
        veterinarianName: vet.fullName,
        phone: vet.mobile,
        profile: vet.profile,
        assigned: true,
      },
    });
  } catch (error) { next(error); }
};

const unassignPrivateVet = async (req, res, next) => {
  try {
    const { veterinarianId, vetId } = req.body || {};
    const targetId = clean(veterinarianId || vetId);
    const farmer = await User.findById(req.user._id);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });

    let current = Array.isArray(farmer.profile?.assignedVeterinarianIds)
      ? farmer.profile.assignedVeterinarianIds.map(String)
      : [];

    if (targetId) {
      current = current.filter((id) => id !== targetId);
    } else {
      current = [];
    }

    farmer.profile = {
      ...(farmer.profile || {}),
      assignedVeterinarianIds: current,
      assignedVeterinarianId: current[0] || null,
      assignedVeterinarianName: current.length ? farmer.profile?.assignedVeterinarianName : '',
    };
    await farmer.save();

    return res.status(200).json({
      success: true,
      message: 'Private veterinarian selection updated.',
      data: { assignedVeterinarianIds: current },
    });
  } catch (error) { next(error); }
};

const getMyPrivateVet = async (req, res, next) => {
  try {
    const farmer = await User.findById(req.user._id).lean();
    const assignedIds = Array.isArray(farmer?.profile?.assignedVeterinarianIds)
      ? farmer.profile.assignedVeterinarianIds.map(String).filter(mongoose.isValidObjectId)
      : (farmer?.profile?.assignedVeterinarianId && mongoose.isValidObjectId(farmer.profile.assignedVeterinarianId) ? [String(farmer.profile.assignedVeterinarianId)] : []);

    if (!assignedIds.length) {
      return res.status(200).json({ success: true, data: { veterinarians: [], primary: null } });
    }

    const vets = await User.find({ _id: { $in: assignedIds }, status: 'active' }).select('_id fullName mobile email profile role').lean();
    const items = vets.map((v) => ({
      id: String(v._id),
      name: v.fullName,
      phone: v.mobile,
      email: v.email,
      qualification: v.profile?.qualification || '',
      registrationNumber: v.profile?.regNumber || '',
      institution: v.profile?.hospitalClinic || v.profile?.clinic || 'Veterinary Clinic',
      location: [v.profile?.villageArea || v.profile?.village, v.profile?.taluka, v.profile?.district, v.profile?.state].filter(Boolean).join(', '),
      district: v.profile?.district || '',
      state: v.profile?.state || '',
    }));

    return res.status(200).json({
      success: true,
      data: {
        veterinarians: items,
        primary: items[0] || null,
      },
    });
  } catch (error) { next(error); }
};

module.exports = {
  createRequest,
  listRequests,
  getRequest,
  cancelRequest,
  triggerEmergency,
  listProfessionals,
  assignPrivateVet,
  unassignPrivateVet,
  getMyPrivateVet,
};
