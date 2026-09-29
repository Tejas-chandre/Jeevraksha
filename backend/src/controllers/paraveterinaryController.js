const mongoose = require('mongoose');
const User = require('../models/User');
const Farm = require('../models/Farm');
const Animal = require('../models/Animal');
const RoleRecord = require('../models/RoleRecord');
const Vaccination = require('../models/Vaccination');
const Sample = require('../models/Sample');
const { normalizeRole, ROLES } = require('../utils/roles');
const { nextSampleId, appendTimelineEvent, writeAudit, writeNotification, resolveLaboratory, syncClinicalVaccination } = require('../services/integrationService');

const COLLECTIONS = new Set([
  'cases',
  'visits',
  'assessments',
  'samples',
  'vaccinations',
  'mortality',
  'followups',
  'alerts',
  'profile_settings',
]);

const FARMER_COLLECTIONS = ['livestock', 'health_records', 'vaccinations', 'mortality_reports'];
const FARMER_ROLES = ['Farmer', 'farmer'];
const PARA_ROLES = ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'];
const VET_ROLES = ['Veterinarian', 'veterinarian'];
const LAB_ROLES = ['Laboratory Officer', 'laboratory_officer', 'laboratory'];

const clean = (value) => (value == null ? '' : String(value).trim());
const lower = (value) => clean(value).toLowerCase();

const toItem = (record) => ({
  id: String(record._id),
  ...(record.data || {}),
  _recordId: String(record._id),
  _ownerId: record.owner ? String(record.owner) : '',
  _createdAt: record.createdAt,
  _updatedAt: record.updatedAt,
});

const assignedParavetIds = (farmer) => {
  const ids = farmer?.profile?.assignedParaveterinaryIds
    || farmer?.profile?.assignedParavetIds
    || farmer?.profile?.assignedParaVeterinaryIds
    || [];
  return Array.isArray(ids) ? ids.map(String).filter(Boolean) : [];
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isAssignedFarmer = (farmer, paraId) => assignedParavetIds(farmer).includes(String(paraId));

const getAssignedFarmers = async (paraId) => User.find({
  _id: { $ne: paraId },
  role: { $in: FARMER_ROLES },
  status: 'active',
  $or: [
    { 'profile.assignedParaveterinaryIds': paraId },
    { 'profile.assignedParavetIds': paraId },
    { 'profile.assignedParaVeterinaryIds': paraId },
  ],
}).select('_id fullName mobile email profile').lean();

const getFarmer = async (paraId, farmerId) => {
  if (!mongoose.isValidObjectId(farmerId)) return null;
  const farmer = await User.findOne({
    _id: farmerId,
    role: { $in: FARMER_ROLES },
    status: 'active',
  }).select('_id fullName mobile email profile').lean();
  if (!farmer || !isAssignedFarmer(farmer, paraId)) return null;
  return farmer;
};

const farmerSummary = (farmer) => ({
  id: String(farmer._id),
  farmerId: String(farmer._id),
  fullName: farmer.fullName,
  farmerName: farmer.fullName,
  mobile: farmer.mobile,
  email: farmer.email || '',
  profile: farmer.profile || {},
  state: farmer.profile?.state || '',
  district: farmer.profile?.district || '',
  taluka: farmer.profile?.taluka || farmer.profile?.tehsil || farmer.profile?.block || '',
  village: farmer.profile?.villageArea || farmer.profile?.village || '',
});

const resolveAssignedFarmer = async (paraId, data = {}) => {
  const requestedId = clean(data.farmerId || data.ownerId || data.farmerUserId);
  if (requestedId) {
    return getFarmer(paraId, requestedId);
  }

  const name = clean(data.farmerName || data.farmer);
  if (!name) return null;
  const assigned = await getAssignedFarmers(paraId);
  const exact = assigned.find((farmer) => farmer.fullName.toLowerCase() === name.toLowerCase());
  return exact || assigned.find((farmer) => farmer.fullName.toLowerCase().includes(name.toLowerCase())) || null;
};

const resolveAnimalForFarmer = async (farmerId, data = {}) => {
  const requested = clean(data.animalRecordId || data.animalMongoId);
  const animalId = clean(data.animalId || data.tagNumber || data.tagId);

  if (requested && mongoose.isValidObjectId(requested)) {
    const animal = await Animal.findOne({ _id: requested, owner: farmerId }).lean();
    if (animal) return animal;
  }

  const filters = [{ owner: farmerId }];
  if (animalId) {
    filters.push({ $or: [
      { animalId },
      { tagNumber: animalId },
      { name: animalId },
    ] });
  }
  const animal = animalId
    ? await Animal.findOne({ owner: farmerId, $or: [
      { animalId },
      { tagNumber: animalId },
      { name: animalId },
    ] }).lean()
    : await Animal.findOne({ owner: farmerId, status: 'active' }).sort({ createdAt: -1 }).lean();

  if (animal) return animal;

  const records = await RoleRecord.find({ owner: farmerId, collection: 'livestock' }).sort({ createdAt: -1 }).lean();
  const match = records.find((record) => {
    const d = record.data || {};
    if (!animalId) return false;
    return [d.animalId, d.tagNumber, d.tagId, d.billaNumber, d.name, d.id, d._recordId]
      .filter(Boolean).map(String).includes(animalId);
  });
  return match ? { _id: match._id, ...match.data, __roleRecord: true } : null;
};

const serializeAnimal = (animal, farmer) => {
  const d = animal.__roleRecord ? animal : animal;
  return {
    id: String(animal._id || animal.id || animal._recordId),
    animalRecordId: String(animal._id || animal.id || animal._recordId),
    animalId: clean(d.animalId || d.id || d._id),
    tagNumber: clean(d.tagNumber || d.tagId || d.billaNumber),
    name: clean(d.name || d.animalName),
    animalName: clean(d.name || d.animalName),
    species: clean(d.species || d.category || d.animalType),
    breed: clean(d.breed),
    sex: clean(d.sex || d.gender, 'Unknown'),
    gender: clean(d.gender || d.sex, 'Unknown'),
    age: d.age ?? '',
    weight: d.weight ?? null,
    healthStatus: clean(d.healthStatus || d.status, 'Healthy'),
    vaccinationStatus: clean(d.vaccinationStatus),
    farmId: d.farm ? String(d.farm) : clean(d.farmId),
    farmerId: String(farmer._id),
    farmerName: farmer.fullName,
  };
};

const getAssignedAnimals = async (paraId) => {
  const farmers = await getAssignedFarmers(paraId);
  if (!farmers.length) return [];

  const farmerIds = farmers.map((f) => f._id);
  const [realAnimals, roleAnimals] = await Promise.all([
    Animal.find({ owner: { $in: farmerIds } }).sort({ createdAt: -1 }).lean(),
    RoleRecord.find({ owner: { $in: farmerIds }, collection: 'livestock' }).sort({ createdAt: -1 }).lean(),
  ]);

  const farmerMap = new Map(farmers.map((f) => [String(f._id), f]));
  const result = [];
  const seen = new Set();

  realAnimals.forEach((animal) => {
    const farmer = farmerMap.get(String(animal.owner));
    if (!farmer) return;
    const item = serializeAnimal(animal, farmer);
    const key = `${item.farmerId}:${item.animalId || item.tagNumber || item.id}`;
    if (!seen.has(key)) { seen.add(key); result.push(item); }
  });

  roleAnimals.forEach((record) => {
    const farmer = farmerMap.get(String(record.owner));
    if (!farmer) return;
    const item = serializeAnimal({ _id: record._id, ...record.data }, farmer);
    const key = `${item.farmerId}:${item.animalId || item.tagNumber || item.id}`;
    if (!seen.has(key)) { seen.add(key); result.push(item); }
  });

  return result;
};

const healthRecordType = (collection) => ({
  cases: 'Para-veterinary Field Case',
  visits: 'Para-veterinary Field Visit',
  assessments: 'Para-veterinary Health Assessment',
  samples: 'Para-veterinary Sample Collection',
  vaccinations: 'Para-veterinary Vaccination',
  mortality: 'Para-veterinary Mortality Report',
  followups: 'Para-veterinary Follow-up',
  alerts: 'Para-veterinary Alert',
}[collection] || 'Para-veterinary Record');


const findCaseForWorker = async (paraId, caseId) => {
  const id = clean(caseId);
  if (!id) return null;
  const report = await RoleRecord.findOne({
    collection: 'health_reports',
    'data.caseId': id,
    $or: [
      { 'data.assignedParaveterinaryId': String(paraId) },
      { 'data.assignedParavetId': String(paraId) },
    ],
  });
  return report ? { report, data: report.data || {} } : null;
};

const ensureFarmerAssignment = async (farmerId, paraUser) => {
  if (!mongoose.isValidObjectId(farmerId)) return null;
  const farmer = await User.findOne({ _id: farmerId, role: { $in: FARMER_ROLES }, status: 'active' });
  if (!farmer) return null;
  const ids = assignedParavetIds(farmer);
  if (!ids.includes(String(paraUser._id))) {
    farmer.profile = { ...(farmer.profile || {}), assignedParaveterinaryIds: [...new Set([...ids, String(paraUser._id)])] };
    await farmer.save();
  }
  return farmer;
};

const mirrorToLaboratoryInbox = async (paraUser, item) => {
  if (!item || !clean(item.caseId) || !clean(item.sampleType || item.testRequested)) return { count: 0, item };
  const found = await findCaseForWorker(paraUser._id, item.caseId);
  if (!found?.report) return { count: 0, item, error: 'Canonical assigned health case was not found.' };

  const caseData = found.report.data || {};
  const laboratory = await resolveLaboratory({
    requestedLabId: item.laboratoryId || item.labId,
    requestedLabName: item.destinationLab || item.laboratory || item.labName,
    location: item.location || caseData.location || {
      state: item.state || caseData.state,
      district: item.district || caseData.district,
      taluka: item.taluka || caseData.taluka || caseData.block,
      village: item.village || caseData.village,
    },
  });
  if (!laboratory) return { count: 0, item, error: 'No active laboratory is available for this sample.' };

  const sampleId = clean(item.sampleId) || await nextSampleId(item.caseId);
  const now = new Date().toISOString();
  const data = {
    ...item,
    id: sampleId,
    sampleId,
    caseId: clean(item.caseId),
    farmerId: clean(item.farmerId || found.report.owner),
    farmId: clean(item.farmId || caseData.farmId),
    farmerName: clean(item.farmerName || caseData.farmerName),
    animalId: clean(item.animalId || caseData.animalId),
    animalName: clean(item.animalName || caseData.animalName),
    species: clean(item.species || caseData.species),
    sampleType: clean(item.sampleType),
    suspectedCondition: clean(item.suspectedCondition || item.suspectedCause || caseData.suspectedCondition),
    testRequested: clean(item.testRequested),
    collectionDate: item.collectionDate || item.date || now,
    collectionTime: clean(item.collectionTime || item.time),
    location: item.location || caseData.location || {
      state: item.state || caseData.state || '',
      district: item.district || caseData.district || '',
      taluka: item.taluka || caseData.taluka || caseData.block || '',
      village: item.village || caseData.village || '',
    },
    fieldNotes: clean(item.fieldNotes || item.notes || item.description),
    status: 'Received',
    sourceStatus: 'Sent to Laboratory',
    source: 'Para-veterinary Worker',
    veterinarianId: clean(item.veterinarianId || caseData.assignedVeterinarianId || caseData.veterinarianId),
    veterinarianName: clean(item.veterinarianName || caseData.assignedVeterinarianName || caseData.veterinarianName),
    paraveterinaryId: String(paraUser._id),
    paraveterinaryName: paraUser.fullName,
    laboratoryId: String(laboratory._id),
    laboratoryName: clean(laboratory.profile?.laboratoryName || laboratory.profile?.labName || laboratory.fullName),
    submittedAt: now,
    receivedAt: now,
  };

  await RoleRecord.findOneAndUpdate(
    { owner: laboratory._id, collection: 'samples', 'data.caseId': data.caseId, 'data.sampleId': sampleId },
    { $set: { owner: laboratory._id, role: laboratory.role, collection: 'samples', data } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // Ensure canonical Sample model is created/updated for Laboratory pipeline
  const existingSample = await Sample.findOne({ sampleId });
  if (!existingSample) {
    await Sample.create({
      sampleId,
      caseId: data.caseId,
      owner: found.report.owner,
      animalId: clean(data.animalId || caseData.selectedAnimalIds?.[0] || 'ANIMAL-1'),
      species: clean(data.species || caseData.species || 'Livestock'),
      sampleType: clean(data.sampleType || 'Diagnostic Sample'),
      status: 'RECEIVED',
      collector: paraUser._id,
      laboratory: laboratory._id,
      collectionDate: data.collectionDate ? new Date(data.collectionDate) : new Date(),
      testRequired: clean(data.testRequested || data.testRequired || 'Diagnostic Analysis'),
      notes: clean(data.fieldNotes || data.notes),
      custodyEvents: [
        {
          eventId: `CUST-${Date.now()}`,
          action: 'COLLECTED',
          actor: paraUser._id,
          actorRole: paraUser.role,
          actorName: paraUser.fullName,
          timestamp: new Date(),
          location: clean(data.location?.village || data.location?.district),
          notes: clean(data.fieldNotes || 'Collected in field'),
        },
        {
          eventId: `CUST-${Date.now() + 1}`,
          action: 'RECEIVED',
          actor: laboratory._id,
          actorRole: laboratory.role,
          actorName: clean(laboratory.profile?.laboratoryName || laboratory.fullName),
          timestamp: new Date(),
          location: clean(laboratory.profile?.district || laboratory.fullName),
          notes: 'Dispatched and received by laboratory',
        },
      ],
    });
  } else {
    existingSample.laboratory = laboratory._id;
    existingSample.status = 'RECEIVED';
    await existingSample.save();
  }

  caseData.sampleId = sampleId;
  caseData.laboratoryId = String(laboratory._id);
  caseData.laboratoryName = data.laboratoryName;
  caseData.sampleStatus = 'Received by Laboratory';
  caseData.fieldInvestigationStatus = 'Sample Sent to Laboratory';
  appendTimelineEvent(caseData, {
    stage: 'Sample Collected',
    eventKey: `sample-collected:${sampleId}`,
    sampleId,
    actorId: paraUser._id,
    actorRole: paraUser.role,
    details: `${data.sampleType || 'Sample'} collected by ${paraUser.fullName}.`,
  });
  appendTimelineEvent(caseData, {
    stage: 'Laboratory Testing',
    eventKey: `sample-sent:${sampleId}`,
    sampleId,
    actorId: paraUser._id,
    actorRole: paraUser.role,
    details: `Sample ${sampleId} sent to ${data.laboratoryName}.`,
  });
  found.report.data = caseData;
  await found.report.save();

  await Promise.all([
    writeNotification(laboratory, {
      type: 'Laboratory Sample',
      title: 'New sample received',
      message: `${sampleId} for case ${data.caseId} is ready for laboratory processing.`,
      caseId: data.caseId,
      sampleId,
      notificationKey: `lab-sample:${sampleId}`,
    }),
    writeNotification(found.report.owner, {
      type: 'Case Update',
      title: 'Sample sent to laboratory',
      message: `Sample ${sampleId} for case ${data.caseId} has reached the laboratory.`,
      caseId: data.caseId,
      sampleId,
      notificationKey: `farmer-sample-sent:${sampleId}`,
    }),
    data.veterinarianId && mongoose.isValidObjectId(data.veterinarianId)
      ? writeNotification(data.veterinarianId, {
          type: 'Field Investigation',
          title: 'Field sample collected',
          message: `${paraUser.fullName} collected ${sampleId} for case ${data.caseId}.`,
          caseId: data.caseId,
          sampleId,
          notificationKey: `vet-sample:${sampleId}`,
        })
      : Promise.resolve(null),
    writeAudit(paraUser, 'SAMPLE_SENT_TO_LABORATORY', {
      caseId: data.caseId,
      sampleId,
      laboratoryId: String(laboratory._id),
      farmerId: data.farmerId,
      animalId: data.animalId,
    }, 'Para-veterinary'),
  ]);

  return { count: 1, item: { ...item, ...data, status: 'Sent to Laboratory' } };
};

const syncCanonicalAnimal = async (farmerId, item) => {
  if (!mongoose.isValidObjectId(farmerId) || !item) return null;
  const animal = await resolveAnimalForFarmer(farmerId, item);
  if (!animal || animal.__roleRecord) return animal;
  const updates = {};
  if (item.healthStatus) updates.healthStatus = item.healthStatus;
  if (item.vaccinationStatus) updates.vaccinationStatus = item.vaccinationStatus;
  if (item.weight !== undefined && item.weight !== '') updates.weight = Number(item.weight);
  if (Object.keys(updates).length) await Animal.findByIdAndUpdate(animal._id, { $set: updates });
  return animal;
};

const mirrorToFarmer = async (paraUser, collection, items) => {
  const mirrorable = new Set(['cases', 'visits', 'assessments', 'samples', 'vaccinations', 'mortality', 'followups', 'alerts']);
  if (!mirrorable.has(collection)) return 0;

  let count = 0;
  // Remove the previous mirror for this source before rebuilding it.
  // This prevents deleted/edited para-vet records from remaining stale
  // in the farmer's Health Records page.
  const assignedFarmers = await getAssignedFarmers(paraUser._id);
  if (assignedFarmers.length) {
    await RoleRecord.deleteMany({
      owner: { $in: assignedFarmers.map((farmer) => farmer._id) },
      collection: 'health_records',
      'data.paraveterinaryId': String(paraUser._id),
      'data.sourceCollection': collection,
    });
  }

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const farmer = await resolveAssignedFarmer(paraUser._id, item);
    if (!farmer) continue;

    const sourceId = clean(item.id || item._recordId || `${collection}-${Date.now()}-${Math.random()}`);
    const data = {
      id: `PARA-${collection}-${sourceId}`,
      caseId: clean(item.caseId),
      farmerId: String(farmer._id),
      farmerName: farmer.fullName,
      animalId: clean(item.animalId),
      animalName: clean(item.animalName || item.name),
      species: clean(item.species || item.animalType),
      recordType: healthRecordType(collection),
      issue: clean(item.reportedIssue || item.visibleSymptoms || item.suspectedCause || item.suspectedCondition || item.title || healthRecordType(collection)),
      diagnosis: clean(item.diagnosis || item.suspectedCondition),
      details: clean(item.notes || item.description || item.reason || item.result),
      status: clean(item.status || 'Recorded'),
      reviewStatus: 'Recorded by Para-veterinary Worker',
      recordedBy: 'Paraveterinary Worker',
      paraveterinaryId: String(paraUser._id),
      paraveterinaryName: paraUser.fullName,
      date: item.date || item.collectionDate || item.reportedDate || item.scheduledDate || new Date().toISOString().slice(0, 10),
      sourceCollection: collection,
      sourceRecordId: sourceId,
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await RoleRecord.findOneAndUpdate(
      {
        owner: farmer._id,
        collection: 'health_records',
        'data.paraveterinaryId': String(paraUser._id),
        'data.sourceCollection': collection,
        'data.sourceRecordId': sourceId,
      },
      { $set: { owner: farmer._id, role: farmer.role, collection: 'health_records', data } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    count += 1;
  }
  return count;
};

const hydrate = async (req, res, next) => {
  try {
    const paraId = req.user._id;
    const directlyAssignedFarmers = await getAssignedFarmers(paraId);
    const assignedCaseReports = await RoleRecord.find({
      collection: 'health_reports',
      $or: [
        { 'data.assignedParaveterinaryId': String(paraId) },
        { 'data.assignedParavetId': String(paraId) },
      ],
    }).select('owner data createdAt updatedAt').lean();
    const caseFarmerIds = assignedCaseReports.map((r) => String(r.owner)).filter((id) => mongoose.isValidObjectId(id));
    const caseFarmers = caseFarmerIds.length ? await User.find({ _id: { $in: caseFarmerIds }, role: { $in: FARMER_ROLES }, status: 'active' }).select('_id fullName mobile email profile').lean() : [];
    const farmerMap = new Map([...directlyAssignedFarmers, ...caseFarmers].map((f) => [String(f._id), f]));
    const farmers = [...farmerMap.values()];
    const farmerIds = farmers.map((f) => f._id);

    const ownRecords = await RoleRecord.find({ owner: paraId }).sort({ createdAt: -1 }).lean();
    const data = Object.fromEntries([...COLLECTIONS].map((c) => [c, []]));
    ownRecords.forEach((record) => {
      if (data[record.collection]) data[record.collection].push(toItem(record));
    });

    const [animals, farms, farmerHealth, farmerVaccinations, farmerMortality] = await Promise.all([
      getAssignedAnimals(paraId),
      Farm.find({ owner: { $in: farmerIds }, status: 'active' }).sort({ createdAt: -1 }).lean(),
      RoleRecord.find({ owner: { $in: farmerIds }, collection: 'health_records' }).sort({ createdAt: -1 }).lean(),
      Vaccination.find({ owner: { $in: farmerIds } }).sort({ date: -1, createdAt: -1 }).lean(),
      RoleRecord.find({ owner: { $in: farmerIds }, collection: 'mortality_reports' }).sort({ createdAt: -1 }).lean(),
    ]);

    // Farmer-originated health cases are visible to the para-vet as assigned cases.
    const assignedHealth = farmerHealth.filter((record) => {
      const d = record.data || {};
      return clean(d.assignedParaveterinaryId || d.assignedParavetId) === String(paraId);
    });
    const farmerCases = assignedHealth.map(toItem).map((item) => ({
      ...item,
      farmerName: item.farmerName || farmers.find((f) => String(f._id) === String(item._ownerId))?.fullName || '',
      farmerId: item.farmerId || item._ownerId,
      source: 'Veterinarian → Para-veterinary',
      assignedTo: String(paraId),
      furtherInvestigationRequired: true,
    }));
    data.cases = [...data.cases.filter((c) => !c._sourceRecordId), ...farmerCases];

    return res.json({
      success: true,
      message: 'Para-veterinary workspace hydrated from MongoDB.',
      data: {
        data,
        farmers: farmers.map(farmerSummary),
        animals,
        farms: farms.map((farm) => ({ ...farm, id: String(farm._id), farmId: String(farm._id), ownerId: String(farm.owner) })),
        farmerHealthRecords: farmerHealth.map(toItem),
        farmerVaccinations: farmerVaccinations.map((record) => ({
          ...record,
          id: String(record._id),
          _recordId: String(record._id),
          farmerId: String(record.owner),
          farmerName: farmers.find((farmer) => String(farmer._id) === String(record.owner))?.fullName || '',
        })),
        farmerMortalityReports: farmerMortality.map(toItem),
        meta: { assignedFarmerCount: farmers.length, assignedAnimalCount: animals.length, assignedFarmCount: farms.length },
      },
    });
  } catch (error) { next(error); }
};

const listAssignedFarmers = async (req, res, next) => {
  try {
    const farmers = await getAssignedFarmers(req.user._id);
    return res.json({ success: true, data: { items: farmers.map(farmerSummary) } });
  } catch (error) { next(error); }
};

const listFarmerAnimals = async (req, res, next) => {
  try {
    const farmer = await getFarmer(req.user._id, req.params.farmerId);
    if (!farmer) return res.status(403).json({ success: false, message: 'Farmer is not assigned to this para-veterinary worker.' });
    const [real, roleRecords] = await Promise.all([
      Animal.find({ owner: farmer._id, status: { $ne: 'deceased' } }).sort({ createdAt: -1 }).lean(),
      RoleRecord.find({ owner: farmer._id, collection: 'livestock' }).sort({ createdAt: -1 }).lean(),
    ]);
    const items = [
      ...real.map((a) => serializeAnimal(a, farmer)),
      ...roleRecords.map((r) => serializeAnimal({ _id: r._id, ...r.data }, farmer)),
    ];
    const unique = [];
    const seen = new Set();
    items.forEach((item) => {
      const key = `${item.animalId}:${item.tagNumber}:${item.farmerId}`;
      if (!seen.has(key)) { seen.add(key); unique.push(item); }
    });
    return res.json({ success: true, data: { items: unique } });
  } catch (error) { next(error); }
};

const assignFarmer = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.farmerId)) return res.status(400).json({ success: false, message: 'Invalid farmer ID.' });
    const assignedCase = await RoleRecord.findOne({
      owner: req.params.farmerId,
      collection: 'health_reports',
      $or: [
        { 'data.assignedParaveterinaryId': String(req.user._id) },
        { 'data.assignedParavetId': String(req.user._id) },
      ],
    }).lean();
    if (!assignedCase) {
      return res.status(403).json({ success: false, message: 'Farmer assignment must originate from an authorized veterinary investigation.' });
    }
    const farmer = await ensureFarmerAssignment(req.params.farmerId, req.user);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });
    await writeAudit(req.user, 'PARAVET_FARMER_ASSIGNMENT_CONFIRMED', { farmerId: String(farmer._id), caseId: clean(assignedCase.data?.caseId) }, 'Para-veterinary');
    return res.json({ success: true, message: 'Authorized farmer assignment confirmed.', data: { farmerId: String(farmer._id), paraveterinaryId: String(req.user._id), assigned: true } });
  } catch (error) { next(error); }
};

const unassignFarmer = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.farmerId)) return res.status(400).json({ success: false, message: 'Invalid farmer ID.' });
    const farmer = await User.findOne({ _id: req.params.farmerId, role: { $in: FARMER_ROLES } });
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });
    farmer.profile = { ...(farmer.profile || {}), assignedParaveterinaryIds: assignedParavetIds(farmer).filter((id) => id !== String(req.user._id)) };
    await farmer.save();
    return res.json({ success: true, message: 'Farmer unassigned.', data: { farmerId: String(farmer._id), assigned: false } });
  } catch (error) { next(error); }
};

const listRecords = async (req, res, next) => {
  try {
    const { collection } = req.params;
    if (!COLLECTIONS.has(collection)) return res.status(400).json({ success: false, message: 'Unsupported para-veterinary collection.' });
    const records = await RoleRecord.find({ owner: req.user._id, collection }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: { items: records.map(toItem) } });
  } catch (error) { next(error); }
};

const replaceRecords = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { collection } = req.params;
    if (!COLLECTIONS.has(collection)) return res.status(400).json({ success: false, message: 'Unsupported para-veterinary collection.' });
    const items = Array.isArray(req.body?.items)
      ? req.body.items.filter((item) => item && typeof item === 'object').slice(0, 500)
      : [];

    const linkedCollections = new Set(['cases', 'visits', 'assessments', 'samples', 'followups']);
    const normalized = [];
    const rejected = [];
    for (const raw of items) {
      const item = { ...raw };
      if (!item.id) item.id = `${collection.toUpperCase()}-${new mongoose.Types.ObjectId().toString()}`;
      if (!item.caseId && collection !== 'profile_settings') item.caseId = item.healthCaseId || item.case || '';
      if (item.caseId) item.caseId = String(item.caseId);

      let canonical = null;
      if (linkedCollections.has(collection)) {
        canonical = await findCaseForWorker(req.user._id, item.caseId);
        if (!canonical?.report) {
          rejected.push({ id: item.id, caseId: item.caseId, reason: 'Record is not linked to an assigned canonical Farmer health case.' });
          continue;
        }
        const c = canonical.report.data || {};
        item.caseId = clean(c.caseId);
        item.farmerId = String(canonical.report.owner);
        item.farmerName = item.farmerName || c.farmerName || '';
        item.farmId = clean(item.farmId || c.farmId);
        item.animalId = clean(item.animalId || c.animalId);
        item.animalName = clean(item.animalName || c.animalName);
        item.species = clean(item.species || c.species);
        item.veterinarianId = clean(item.veterinarianId || c.assignedVeterinarianId || c.veterinarianId);
        item.veterinarianName = clean(item.veterinarianName || c.assignedVeterinarianName || c.veterinarianName);
        item.paraveterinaryId = String(req.user._id);
        item.paraveterinaryName = req.user.fullName;
        item.state = item.state || c.state || c.location?.state || '';
        item.district = item.district || c.district || c.location?.district || '';
        item.taluka = item.taluka || c.taluka || c.block || c.location?.taluka || c.location?.block || '';
        item.village = item.village || c.village || c.location?.village || '';
      }

      const farmer = await resolveAssignedFarmer(req.user._id, item);
      if (!farmer && collection !== 'profile_settings' && collection !== 'alerts') {
        rejected.push({ id: item.id, caseId: item.caseId, reason: 'Farmer is not authorized for this para-veterinary worker.' });
        continue;
      }
      if (farmer) {
        item.farmerId = String(farmer._id);
        item.farmerName = farmer.fullName;
        item.village = item.village || farmer.profile?.village || farmer.profile?.villageArea || '';
        item.district = item.district || farmer.profile?.district || '';
        item.state = item.state || farmer.profile?.state || '';
        if (item.animalId) {
          const animal = await syncCanonicalAnimal(farmer._id, item);
          if (animal) {
            item.animalRecordId = String(animal._id || animal.id || '');
            item.species = item.species || animal.species || '';
            item.animalName = item.animalName || animal.name || '';
            item.tagNumber = item.tagNumber || animal.tagNumber || '';
            item.farmId = item.farmId || String(animal.farm || '');
          }
        }
      }

      if (collection === 'samples' && item.caseId && !clean(item.sampleId)) item.sampleId = await nextSampleId(item.caseId);
      normalized.push(item);
    }

    let savedItems = [];
    await session.withTransaction(async () => {
      await RoleRecord.deleteMany({ owner: req.user._id, collection }).session(session);
      if (normalized.length) {
        const inserted = await RoleRecord.insertMany(normalized.map((data) => ({
          owner: req.user._id,
          role: req.user.role,
          collection,
          data,
        })), { ordered: true, session });
        savedItems = inserted.map(toItem);
      }
    });

    // Synchronize canonical case state before mirroring to downstream pages.
    for (const item of normalized) {
      if (!linkedCollections.has(collection) || !item.caseId) continue;
      const found = await findCaseForWorker(req.user._id, item.caseId);
      if (!found?.report) continue;
      const c = found.report.data || {};
      const now = new Date().toISOString();
      if (collection === 'visits') {
        c.fieldVisit = { ...item, paraveterinaryId: String(req.user._id), updatedAt: now };
        c.fieldVisitStatus = clean(item.status || 'Completed');
        appendTimelineEvent(c, { stage: 'Field Visit', eventKey: `field-visit:${item.id}`, actorId: req.user._id, actorRole: req.user.role, details: clean(item.notes || item.observations || 'Field visit completed.') });
      } else if (collection === 'assessments') {
        c.fieldAssessment = { ...item, paraveterinaryId: String(req.user._id), updatedAt: now };
        c.fieldInvestigationStatus = 'Assessment Completed';
        appendTimelineEvent(c, { stage: 'Field Assessment', eventKey: `field-assessment:${item.id}`, actorId: req.user._id, actorRole: req.user.role, details: clean(item.notes || item.observations || item.suspectedCondition || 'Field assessment recorded.') });
      } else if (collection === 'followups') {
        c.paraveterinaryFollowUp = { ...item, updatedAt: now };
        appendTimelineEvent(c, { stage: 'Para-veterinary Follow-up', eventKey: `para-followup:${item.id}`, actorId: req.user._id, actorRole: req.user.role, details: clean(item.notes || item.result || 'Field follow-up recorded.') });
      }
      found.report.data = c;
      await found.report.save();
      if (c.assignedVeterinarianId && mongoose.isValidObjectId(c.assignedVeterinarianId) && ['visits', 'assessments', 'followups'].includes(collection)) {
        await writeNotification(c.assignedVeterinarianId, {
          type: 'Field Investigation',
          title: 'Field investigation updated',
          message: `${req.user.fullName} updated ${collection} for case ${item.caseId}.`,
          caseId: item.caseId,
          notificationKey: `vet-para-${collection}:${item.caseId}:${item.id}`,
        });
      }
      await writeAudit(req.user, `PARAVET_${collection.toUpperCase()}_UPDATED`, { caseId: item.caseId, recordId: item.id, farmerId: item.farmerId, animalId: item.animalId }, 'Para-veterinary');
    }

    if (collection === 'vaccinations') {
      for (const item of normalized) {
        if (mongoose.isValidObjectId(item.farmerId)) await syncClinicalVaccination({ farmerId: item.farmerId, actor: req.user, item, sourceCollection: collection });
      }
    }

    const mirrored = await mirrorToFarmer(req.user, collection, normalized);
    let labInbox = 0;
    if (collection === 'samples') {
      for (const item of normalized) {
        const routed = await mirrorToLaboratoryInbox(req.user, item);
        labInbox += routed.count || 0;
        if (routed.item?.sampleId) {
          await RoleRecord.updateOne(
            { owner: req.user._id, collection: 'samples', 'data.id': item.id },
            { $set: { 'data.sampleId': routed.item.sampleId, 'data.laboratoryId': routed.item.laboratoryId, 'data.laboratoryName': routed.item.laboratoryName, 'data.status': routed.item.status } }
          );
        }
      }
    }

    return res.json({
      success: true,
      message: 'Para-veterinary records saved to MongoDB and synchronized.',
      data: { collection, items: savedItems, count: savedItems.length, rejected, rejectedCount: rejected.length, mirroredToFarmerHealthRecords: mirrored, sentToLaboratoryInbox: labInbox },
    });
  } catch (error) { next(error); } finally { await session.endSession(); }
};

const assignCase = async (req, res, next) => {
  try {
    const caseId = clean(req.params.caseId);
    const found = await findCaseForWorker(req.user._id, caseId);
    if (!found?.report) return res.status(404).json({ success: false, message: 'Case not found or not assigned to this para-veterinary worker.' });
    const farmer = await ensureFarmerAssignment(found.report.owner, req.user);
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });
    const d = found.report.data || {};
    d.assignedParaveterinaryId = String(req.user._id);
    d.assignedParaveterinaryName = req.user.fullName;
    d.paraveterinaryAssignedAt = d.paraveterinaryAssignedAt || new Date().toISOString();
    d.furtherInvestigationRequired = true;
    d.status = d.status === 'Resolved' ? d.status : 'Further Investigation Required';
    appendTimelineEvent(d, { stage: 'Paraveterinary Assigned', eventKey: `para-assigned:${caseId}:${req.user._id}`, actorId: req.user._id, actorRole: req.user.role, details: `Assigned to ${req.user.fullName}.` });
    found.report.data = d;
    await found.report.save();
    await Promise.all([
      writeAudit(req.user, 'PARAVET_CASE_ACCEPTED', { caseId, farmerId: String(farmer._id) }, 'Para-veterinary'),
      writeNotification(farmer._id, { type: 'Case Update', title: 'Field investigation accepted', message: `${req.user.fullName} accepted the field investigation for case ${caseId}.`, caseId, notificationKey: `farmer-para-accepted:${caseId}` }),
    ]);
    return res.json({ success: true, message: 'Case assignment accepted.', data: { caseId, farmerId: String(farmer._id), paraveterinaryId: String(req.user._id) } });
  } catch (error) { next(error); }
};

const saveProfile = async (req, res, next) => {
  try {
    const existing = await RoleRecord.findOne({ owner: req.user._id, collection: 'profile_settings' });
    const payload = req.body && typeof req.body === 'object' ? req.body : {};
    const record = await RoleRecord.findOneAndUpdate(
      { owner: req.user._id, collection: 'profile_settings' },
      { owner: req.user._id, role: req.user.role, collection: 'profile_settings', data: payload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ success: true, message: 'Para-veterinary profile settings saved.', data: { item: toItem(record), replaced: Boolean(existing) } });
  } catch (error) { next(error); }
};

module.exports = {
  hydrate,
  listAssignedFarmers,
  listFarmerAnimals,
  assignFarmer,
  unassignFarmer,
  assignCase,
  listRecords,
  replaceRecords,
  saveProfile,
};
