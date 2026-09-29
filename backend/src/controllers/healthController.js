const mongoose = require('mongoose');
const RoleRecord = require('../models/RoleRecord');
const Animal = require('../models/Animal');
const Farm = require('../models/Farm');
const Evidence = require('../models/Evidence');
const User = require('../models/User');
const { normalizeRole, ROLES } = require('../utils/roles');
const { generateCanonicalCaseId, appendTimelineEvent, writeAudit, writeNotification } = require('../services/integrationService');
const { createHealthEvent } = require('../services/v2/healthEventService');
const { evaluateRisk } = require('../services/v2/riskService');
const { createCanonicalCase } = require('../services/v2/caseService');

const REPORTS = 'health_reports';
const RECORDS = 'health_records';
const ALERTS = 'alerts';
const LIVESTOCK = 'livestock';

const clean = (value) => (typeof value === 'string' ? value.trim() : value);
const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);
const lower = (value) => String(value || '').trim().toLowerCase();

const eligibleVeterinariansForLocation = (veterinarians, location) => {
  const target = {
    state: lower(location.state),
    district: lower(location.district),
    taluka: lower(location.taluka || location.tehsil || location.block),
    village: lower(location.village || location.villageArea),
  };
  const sameJurisdiction = (veterinarian) => {
    const profile = veterinarian.profile || {};
    const state = lower(profile.state || veterinarian.state);
    const district = lower(profile.district || veterinarian.district);
    return (!target.state || state === target.state) && (!target.district || district === target.district);
  };
  const regionOf = (veterinarian) => {
    const profile = veterinarian.profile || {};
    return {
      taluka: lower(profile.taluka || profile.tehsil || profile.block),
      village: lower(profile.village || profile.villageArea || profile.villageCity),
    };
  };

  const inJurisdiction = veterinarians.filter(sameJurisdiction);
  const villageMatches = target.village
    ? inJurisdiction.filter((veterinarian) => regionOf(veterinarian).village === target.village)
    : [];
  if (villageMatches.length) return villageMatches;

  return target.taluka
    ? inJurisdiction.filter((veterinarian) => regionOf(veterinarian).taluka === target.taluka)
    : [];
};

const chooseVeterinarian = (veterinarians) => veterinarians.length
  ? veterinarians[Math.floor(Math.random() * veterinarians.length)]
  : null;

const assignVeterinarian = async (location, farmer) => {
  const veterinarians = await User.find({
    role: { $in: ['Veterinarian', 'veterinarian'] },
    status: 'active',
  }).select('_id role fullName mobile email profile state district').lean();
  const profile = farmer?.profile || {};
  const targetLocation = {
    state: location.state || profile.state,
    district: location.district || profile.district,
    taluka: location.taluka || location.tehsil || location.block || profile.taluka || profile.tehsil || profile.block,
    village: location.village || location.villageArea || profile.village || profile.villageArea,
  };
  return chooseVeterinarian(eligibleVeterinariansForLocation(veterinarians, targetLocation));
};

const withAssignedVeterinarian = async (record) => {
  const report = toItem(record);
  const veterinarianId = report.assignedVeterinarianId;
  const veterinarian = mongoose.isValidObjectId(veterinarianId)
    ? await User.findOne({ _id: veterinarianId, role: { $in: ['Veterinarian', 'veterinarian'] } })
      .select('_id fullName role mobile email profile').lean()
    : null;
  const profile = veterinarian?.profile || {};
  return {
    ...report,
    assignedVeterinarian: veterinarian ? {
      id: String(veterinarian._id),
      fullName: veterinarian.fullName,
      role: veterinarian.role,
      mobile: veterinarian.mobile,
      phone: veterinarian.mobile,
      email: veterinarian.email || '',
      profile: {
        title: profile.title || '',
        qualification: profile.qualification || '',
        specialization: profile.specialization || '',
        hospitalClinic: profile.hospitalClinic || '',
        address: profile.address || '',
        state: profile.state || '',
        district: profile.district || '',
        taluka: profile.taluka || profile.tehsil || profile.block || '',
        village: profile.village || profile.villageArea || '',
      },
    } : null,
  };
};

const getEvidenceBucket = () => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    const error = new Error('MongoDB is not connected.');
    error.statusCode = 503;
    throw error;
  }

  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'evidence',
  });
};

const toItem = (record) => ({
  id: record._id.toString(),
  ...record.data,
  _recordId: record._id.toString(),
  _ownerId: record.owner?.toString?.() || String(record.owner || ''),
  _createdAt: record.createdAt,
  _updatedAt: record.updatedAt,
});

const validateReport = (body) => {
  if (!clean(body.groupCategory)) return 'Species group is required.';

  const affectedType = clean(body.affectedType || 'group');
  if (!['single', 'multiple', 'group', 'herd'].includes(affectedType)) {
    return 'Invalid affected livestock type.';
  }

  const selectedIds = Array.isArray(body.selectedAnimalIds)
    ? body.selectedAnimalIds.filter(Boolean)
    : [];

  if (!selectedIds.length) {
    return 'At least one registered livestock animal must be selected.';
  }

  if (!Array.isArray(body.symptoms) || body.symptoms.length === 0) {
    return 'At least one symptom is required.';
  }

  if (!clean(body.symptomStartDate)) {
    return 'Symptom start date is required.';
  }

  const startDate = new Date(`${body.symptomStartDate}T00:00:00`);
  if (Number.isNaN(startDate.getTime())) return 'Invalid symptom start date.';

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (startDate > today) return 'Symptom start date cannot be in the future.';

  if (!['mild', 'moderate', 'severe'].includes(clean(body.severity))) {
    return 'Severity must be mild, moderate or severe.';
  }

  const location = body.location || {};
  if (!clean(location.farmName) || !clean(location.village) || !clean(location.district) || !clean(location.state)) {
    return 'Complete farm, village, district and state details are required.';
  }

  if (body.evidenceFiles !== undefined && !Array.isArray(body.evidenceFiles)) {
    return 'Evidence files must be an array.';
  }

  return null;
};

const findLivestock = async (ownerId, ids) => {
  const objectIds = ids
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const clauses = [
    { 'data.id': { $in: ids } },
    { 'data._recordId': { $in: ids } },
    { 'data.animalId': { $in: ids } },
    { 'data.tagNumber': { $in: ids } },
    { 'data.billaNumber': { $in: ids } },
    { 'data.tagId': { $in: ids } },
  ];

  if (objectIds.length) clauses.unshift({ _id: { $in: objectIds } });

  return RoleRecord.find({
    owner: ownerId,
    collection: LIVESTOCK,
    $or: clauses,
    // Historical/deceased livestock stays in MongoDB, but cannot be
    // selected for a new health issue. This protects the API even if a
    // stale browser cache still contains an old animal.
    'data.status': { $nin: ['deceased', 'Deceased'] },
    'data.healthStatus': { $nin: ['deceased', 'Deceased'] },
  }).lean();
};

const getFarm = async (ownerId) => {
  const farm = await RoleRecord.findOne({
    owner: ownerId,
    collection: 'farm',
  }).sort({ createdAt: -1 }).lean();

  return farm ? { ...(farm.data || {}), _recordId: String(farm._id) } : {};
};

const notifyAssignedVeterinarian = async (veterinarian, farmer, report) => {
  if (!veterinarian) return;
  const loc = report.location || {};
  await writeNotification(veterinarian, {
    notificationKey: `new-case:${report.caseId}`,
    title: 'New livestock health case',
    message: `${farmer.fullName || 'A farmer'} submitted case ${report.caseId} for veterinary review.`,
    type: 'New Case',
    priority: report.severity === 'severe' ? 'High' : 'Medium',
    caseId: report.caseId,
    relatedTo: report.caseId,
    location: [loc.village, loc.district, loc.state].filter(Boolean).join(', '),
  });
};

const normalizeEvidenceFiles = async (ownerId, files) => {
  if (!Array.isArray(files) || !files.length) return [];
  const bucket = getEvidenceBucket();
  const normalized = [];
  for (const file of files.slice(0, 5)) {
    const fileId = file?.fileId || file?.id;
    if (!fileId || !mongoose.isValidObjectId(fileId)) {
      throw Object.assign(new Error('Each health evidence item must reference a securely uploaded evidence file.'), { statusCode: 400, code: 'INVALID_EVIDENCE_REFERENCE' });
    }
    const [gridFile] = await bucket.find({
      _id: new mongoose.Types.ObjectId(fileId),
      'metadata.owner': { $in: [String(ownerId), ownerId] },
    }).toArray();
    if (!gridFile) {
      throw Object.assign(new Error(`Evidence file ${fileId} was not found or is not owned by the farmer.`), { statusCode: 400, code: 'EVIDENCE_NOT_OWNED' });
    }
    normalized.push({
      id: String(gridFile._id), fileId: String(gridFile._id), name: gridFile.filename,
      mimeType: gridFile.contentType || file.mimeType || '',
      type: String(gridFile.contentType || '').startsWith('video/') ? 'video'
        : String(gridFile.contentType || '').startsWith('audio/') ? 'audio'
          : gridFile.contentType === 'application/pdf' ? 'document' : 'image',
      size: gridFile.length, url: `/api/evidence/${gridFile._id}`,
    });
  }
  return normalized;
};

const bindEvidenceFiles = async ({ ownerId, evidenceFiles, caseId, animalIds, evidenceType, session }) => {
  if (!evidenceFiles.length) return;
  const ids = evidenceFiles.map((item) => new mongoose.Types.ObjectId(item.fileId));
  await mongoose.connection.db.collection('evidence.files').updateMany(
    { _id: { $in: ids }, 'metadata.owner': { $in: [String(ownerId), ownerId] } },
    { $set: { 'metadata.caseId': caseId, 'metadata.animalIds': animalIds, 'metadata.evidenceType': evidenceType } },
    { session }
  );
  await Evidence.updateMany(
    { gridFsFileId: { $in: ids }, owner: ownerId },
    { $set: { caseId, animalIds, 'metadata.evidenceType': evidenceType } },
    { session }
  );
};

const makeHealthRecord = (report, animals, farm) => {
  const first = animals[0]?.data || {};
  const symptoms = report.symptoms.map((item) => typeof item === 'string' ? item : item?.label || item?.id || '').filter(Boolean);

  return {
    id: `HR-${report.caseId}`,
    caseId: report.caseId,
    date: report.symptomStartDate,
    time: report.symptomNoticedTime || '',
    animalId: report.selectedAnimalIds?.[0] || '',
    animalName: first.name || '',
    animalTag: first.tagNumber || first.billaNumber || first.tagId || '',
    category: report.groupCategory,
    species: first.species || report.groupCategory,
    recordType: 'Health Issue',
    details: [symptoms.join(', '), report.otherSymptomText ? `Other: ${report.otherSymptomText}` : '', report.additionalInfo || ''].filter(Boolean).join(' | ') || 'Health issue reported by farmer.',
    issue: 'Health Issue',
    diagnosis: 'Pending veterinary assessment',
    doctor: '',
    recordedBy: 'Farmer',
    status: 'Submitted',
    severity: report.severity,
    symptoms,
    evidence: report.evidenceFiles || [],
    location: {
      farmName: farm.farmName || report.location?.farmName || '',
      village: farm.village || report.location?.village || '',
      district: farm.district || report.location?.district || '',
      state: farm.state || report.location?.state || '',
    },
    reportId: report.caseId,
    createdAt: report.submittedAt,
  };
};

const makeAlert = (report) => ({
  id: `AL-${report.caseId}`,
  title: report.severity === 'severe' ? 'Urgent health issue reported' : 'Health issue reported',
  message: 'A new livestock health report is waiting for veterinary review.',
  description: report.symptoms.map((item) => typeof item === 'string' ? item : item?.label || item?.id || '').filter(Boolean).join(', '),
  type: 'Health Issue',
  severity: report.severity === 'severe' ? 'High' : report.severity === 'moderate' ? 'Medium' : 'Info',
  priority: report.severity === 'severe' ? 'Critical' : 'Attention Required',
  status: 'Unread',
  location: report.location?.village || '',
  affectedSpecies: report.groupCategory || '',
  date: report.symptomStartDate,
  caseId: report.caseId,
  evidence: report.evidenceFiles || [],
  createdAt: report.submittedAt,
});

const createHealthReport = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    if (normalizeRole(req.user?.role) !== ROLES.FARMER) {
      return res.status(403).json({ success: false, message: 'Only farmers can submit health reports.' });
    }

    if (!isObject(req.body)) {
      return res.status(400).json({ success: false, message: 'Health report data must be an object.' });
    }

    const validationError = validateReport(req.body);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const ownerId = req.user._id;
    const clientSubmissionId = clean(req.body.clientSubmissionId || req.headers['x-client-submission-id'] || '');
    if (clientSubmissionId) {
      const prior = await RoleRecord.findOne({ owner: ownerId, collection: REPORTS, 'data.clientSubmissionId': clientSubmissionId }).lean();
      if (prior) {
        return res.status(200).json({ success: true, duplicate: true, message: 'Duplicate retry resolved to the existing canonical health case.', data: { report: await withAssignedVeterinarian(prior) } });
      }
    }
    const selectedIds = req.body.selectedAnimalIds.map(clean).filter(Boolean);
    const animals = await findLivestock(ownerId, selectedIds);

    if (animals.length !== selectedIds.length) {
      return res.status(400).json({ success: false, message: 'One or more selected animals do not belong to your registered livestock.' });
    }

    const farm = await getFarm(ownerId);
    // The backend is authoritative for the permanent canonical case ID.
    // Any browser-side draft ID is treated only as a draft reference.
    const caseId = await generateCanonicalCaseId();

    const submittedAt = new Date().toISOString();
    const evidenceFiles = await normalizeEvidenceFiles(ownerId, req.body.evidenceFiles || []);
    const location = req.body.location || {};
    const assignedVeterinarian = await assignVeterinarian({
      state: location.state || farm.state,
      district: location.district || farm.district,
      taluka: location.taluka || location.tehsil || location.block || farm.taluka || farm.tehsil || farm.block,
      village: location.village || location.villageArea || farm.village || farm.villageArea,
    }, req.user);

    const report = {
      ...req.body,
      clientSubmissionId,
      caseId,
      submittedAt,
      createdAt: submittedAt,
      status: 'Submitted',
      reviewStatus: 'Pending Verification',
      caseStatus: 'REPORTED',
      farmerId: ownerId.toString(),
      farmerName: clean(req.user.fullName || req.user.name || req.user.email || ''),
      assignedVeterinarianId: assignedVeterinarian ? String(assignedVeterinarian._id) : '',
      assignedVeterinarianName: assignedVeterinarian?.fullName || '',
      assignedVetName: assignedVeterinarian?.fullName || '',
      assignedAt: assignedVeterinarian ? submittedAt : '',
      farmId: clean(farm._recordId || farm.farmId || farm.id),
      selectedAnimalIds: animals.map((animal) => animal._id.toString()),
      evidenceFiles,
    };
    appendTimelineEvent(report, {
      stage: 'Report Submitted',
      eventKey: `case:${caseId}:submitted`,
      details: 'Health issue report submitted by farmer.',
      caseId,
      actorId: String(ownerId),
      actorRole: req.user.role,
      date: submittedAt,
    });

    const healthRecord = makeHealthRecord(report, animals, farm);
    const alert = makeAlert(report);

    const created = [];
    const updatedAnimals = [];

    await session.withTransaction(async () => {
      created.push(...await RoleRecord.insertMany([
        { owner: ownerId, role: req.user.role, collection: REPORTS, data: report },
        { owner: ownerId, role: req.user.role, collection: RECORDS, data: healthRecord },
        { owner: ownerId, role: req.user.role, collection: ALERTS, data: alert },
      ], { session, ordered: true }));

      const canonicalFarm = await Farm.findOne({ owner: ownerId })
        .sort({ createdAt: 1 })
        .session(session);
      const longitude = Number(report.location?.longitude);
      const latitude = Number(report.location?.latitude);

      await createCanonicalCase({
        caseId,
        owner: ownerId,
        farm: canonicalFarm?._id || null,
        farmId: clean(canonicalFarm?.farmId || report.farmId),
        animalIds: report.selectedAnimalIds,
        source: 'HEALTH_REPORT',
        sourceCollection: REPORTS,
        sourceRecordId: created[0]._id,
        clientSubmissionId,
        status: 'REPORTED',
        species: report.groupCategory,
        symptoms: report.symptoms,
        location: Number.isFinite(longitude) && Number.isFinite(latitude)
          ? { type: 'Point', coordinates: [longitude, latitude] }
          : undefined,
        geography: {
          state: clean(report.location?.state),
          district: clean(report.location?.district),
          block: clean(report.location?.block || report.location?.taluka || report.location?.tehsil),
          village: clean(report.location?.village),
        },
        createdBy: ownerId,
        createdByRole: req.user.role,
        assignedVeterinarian: assignedVeterinarian?._id || null,
        evidenceIds: evidenceFiles.map((item) => item.fileId),
        timeline: (report.timeline || []).map((event) => ({
          eventId: event.eventKey,
          eventType: 'HEALTH_REPORT_SUBMITTED',
          stage: event.stage,
          status: 'REPORTED',
          actor: ownerId,
          actorId: String(ownerId),
          actorRole: req.user.role,
          objectType: 'HealthReport',
          objectId: String(created[0]._id),
          details: event.details,
          occurredAt: event.date,
          metadata: event.metadata || {},
        })),
        session,
      })

      await bindEvidenceFiles({
        ownerId, evidenceFiles, caseId, animalIds: report.selectedAnimalIds, evidenceType: 'health_issue', session,
      });;

      const livestockRecords = await RoleRecord.find({
        _id: { $in: animals.map((animal) => animal._id) },
        owner: ownerId,
        collection: LIVESTOCK,
      }).session(session);

      const healthStatus = report.severity === 'severe' ? 'Critical' : 'Needs Attention';
      for (const animal of livestockRecords) {
        animal.data = {
          ...(animal.data || {}),
          healthStatus,
          lastHealthReportId: caseId,
          lastHealthUpdate: submittedAt,
          updatedAt: submittedAt,
        };
        await animal.save({ session });
        updatedAnimals.push(toItem(animal));
      }

      // Keep the canonical Animal collection synchronized when it exists.
      for (const roleAnimal of animals) {
        const data = roleAnimal.data || {};
        const animalMongoId = data.animalMongoId;
        const businessAnimalId = data.animalId || data.id || '';
        const tagNumber = data.tagNumber || data.billaNumber || data.tagId || '';
        const clauses = [];
        if (mongoose.isValidObjectId(animalMongoId)) clauses.push({ _id: animalMongoId });
        if (businessAnimalId) clauses.push({ animalId: businessAnimalId });
        if (tagNumber) clauses.push({ tagNumber });
        if (clauses.length) {
          await Animal.updateMany({ owner: ownerId, $or: clauses }, { $set: { healthStatus } }, { session });
        }
      }
    });

    await Promise.all([
      writeAudit(req.user, 'HEALTH_CASE_CREATED', { caseId, farmerId: String(ownerId), farmId: report.farmId, animalIds: report.selectedAnimalIds }, 'Farmer'),
      writeNotification(req.user, {
        notificationKey: `case-created:${caseId}`,
        title: 'Health case submitted',
        message: `Case ${caseId} has been submitted for veterinary review.`,
        type: 'Case Created',
        priority: report.severity === 'severe' ? 'High' : 'Info',
        caseId,
      }),
      notifyAssignedVeterinarian(assignedVeterinarian, req.user, report),
    ]);

    let intelligence = null;
    try {
      const primary = animals[0];
      const primaryData = primary?.data || {};
      const primaryAnimalId = clean(primaryData.animalId || primaryData.id || primaryData.tagNumber || primaryData.billaNumber || primary?._id);
      for (const animal of animals) {
        const d = animal.data || {};
        await createHealthEvent({
          ownerId, actor: req.user, caseId, animalId: clean(d.animalId || d.id || d.tagNumber || d.billaNumber || animal._id),
          eventType: 'HEALTH_REPORT', sourceChannel: 'WEB', symptoms: report.symptoms, severity: report.severity,
          payload: { affectedType: report.affectedType, affectedCount: animals.length, evidenceCount: evidenceFiles.length },
          location: report.location, clientSubmissionId: clientSubmissionId ? `health-event:${clientSubmissionId}:${animal._id}` : '', eventAt: submittedAt,
        });
      }
      intelligence = await evaluateRisk({ caseId, ownerId, animalId: primaryAnimalId, symptoms: report.symptoms, trigger: 'FARMER_REPORT', actor: req.user });
    } catch (intelligenceError) {
      console.warn('[JeevRaksha 2.0] Health intelligence enrichment skipped:', intelligenceError.message);
      intelligence = { status: 'PARTIAL', message: intelligenceError.message };
    }

    return res.status(201).json({
      success: true,
      message: 'Health report submitted successfully.',
      data: {
        report: await withAssignedVeterinarian(created[0]),
        healthRecord: toItem(created[1]),
        alert: toItem(created[2]),
        updatedAnimals,
        intelligence,
      },
    });
  } catch (error) {
    // Evidence is uploaded separately. Never destroy a user's pre-uploaded
    // evidence when a case transaction fails; retry/idempotency can safely
    // bind it on the next successful submission.
    next(error);
  } finally {
    await session.endSession();
  }
};

const listHealthRecords = async (req, res, next) => {
  try {
    const records = await RoleRecord.find({
      owner: req.user._id,
      collection: RECORDS,
      'data.issue': { $nin: ['Mortality', 'mortality'] },
      'data.recordType': { $nin: ['Mortality', 'mortality'] },
    }).sort({ createdAt: -1 }).lean();

    return res.status(200).json({
      success: true,
      message: 'Health records fetched successfully.',
      data: { items: records.map(toItem), count: records.length },
    });
  } catch (error) { next(error); }
};

const getHealthReport = async (req, res, next) => {
  try {
    const report = await RoleRecord.findOne({
      owner: req.user._id,
      collection: REPORTS,
      'data.caseId': req.params.caseId,
    }).lean();

    if (!report) return res.status(404).json({ success: false, message: 'Health report not found.' });
    return res.status(200).json({ success: true, message: 'Health report fetched successfully.', data: { report: await withAssignedVeterinarian(report) } });
  } catch (error) { next(error); }
};

module.exports = {
  createHealthReport,
  listHealthRecords,
  getHealthReport,
  eligibleVeterinariansForLocation,
  chooseVeterinarian,
};
