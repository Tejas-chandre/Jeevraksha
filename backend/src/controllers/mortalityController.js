const mongoose = require('mongoose');
const RoleRecord = require('../models/RoleRecord');
const Animal = require('../models/Animal');
const User = require('../models/User');
const Farm = require('../models/Farm');
const Evidence = require('../models/Evidence');
const {
  generateCanonicalCaseId,
  writeAudit,
  writeNotification,
} = require('../services/integrationService');
const { createCanonicalCase } = require('../services/v2/caseService');
const { createHealthEvent } = require('../services/v2/healthEventService');
const { evaluateRisk } = require('../services/v2/riskService');
const { normalizeRole, ROLES } = require('../utils/roles');

const COLLECTION = 'mortality_reports';
const LIVESTOCK_COLLECTION = 'livestock';
const HEALTH_RECORDS_COLLECTION = 'health_records';
const ALERTS_COLLECTION = 'alerts';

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

const normalizeEvidenceFiles = async (ownerId, files) => {
  if (!Array.isArray(files) || !files.length) return [];
  const bucket = getEvidenceBucket();
  const normalized = [];
  for (const file of files.slice(0, 5)) {
    const fileId = file?.fileId || file?.id;
    if (!fileId || !mongoose.isValidObjectId(fileId)) {
      throw Object.assign(new Error('Each mortality evidence item must reference a securely uploaded evidence file.'), { statusCode: 400, code: 'INVALID_EVIDENCE_REFERENCE' });
    }
    const [gridFile] = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId), 'metadata.owner': { $in: [ownerId, String(ownerId)] } }).toArray();
    if (!gridFile) throw Object.assign(new Error(`Evidence file ${fileId} was not found or is not owned by the farmer.`), { statusCode: 400, code: 'EVIDENCE_NOT_OWNED' });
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

const bindEvidenceFiles = async ({ ownerId, evidenceFiles, caseId, animalIds, session }) => {
  if (!evidenceFiles.length) return;
  const ids = evidenceFiles.map((item) => new mongoose.Types.ObjectId(item.fileId));
  await mongoose.connection.db.collection('evidence.files').updateMany(
    { _id: { $in: ids }, 'metadata.owner': { $in: [ownerId, String(ownerId)] } },
    { $set: { 'metadata.caseId': caseId, 'metadata.animalIds': animalIds, 'metadata.evidenceType': 'mortality' } },
    { session }
  );
  await Evidence.updateMany(
    { gridFsFileId: { $in: ids }, owner: ownerId },
    { $set: { caseId, animalIds, 'metadata.evidenceType': 'mortality' } },
    { session }
  );
};

const clean = (value) => (typeof value === 'string' ? value.trim() : value);
const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);

const canReviewMortality = (role) => {
  const normalized = normalizeRole(role);
  return [
    ROLES.PARAVETERINARY,
    ROLES.VETERINARIAN,
    ROLES.GOVERNMENT,
    ROLES.SYSTEM,
  ].includes(normalized);
};

const locationScope = (user) => ({
  state: clean(user?.profile?.state || ''),
  district: clean(user?.profile?.district || ''),
  taluka: clean(user?.profile?.taluka || user?.profile?.block || user?.profile?.tehsil || ''),
});

const getReportQuery = async (req) => {
  const normalized = normalizeRole(req.user?.role);
  if (normalized === ROLES.FARMER) return { owner: req.user._id, collection: COLLECTION };
  if (normalized === ROLES.SYSTEM) return { collection: COLLECTION };

  if (normalized === ROLES.GOVERNMENT) {
    const scope = locationScope(req.user);
    const query = { collection: COLLECTION };
    const and = [];
    if (scope.state) and.push({ 'data.farm.state': new RegExp(`^${escapeRegex(scope.state)}$`, 'i') });
    if (scope.district) and.push({ 'data.farm.district': new RegExp(`^${escapeRegex(scope.district)}$`, 'i') });
    if (scope.taluka) and.push({
      $or: [
        { 'data.farm.taluka': new RegExp(`^${escapeRegex(scope.taluka)}$`, 'i') },
        { 'data.taluka': new RegExp(`^${escapeRegex(scope.taluka)}$`, 'i') },
      ]
    });
    if (and.length) query.$and = and;
    return query;
  }

  if ([ROLES.VETERINARIAN, ROLES.PARAVETERINARY].includes(normalized)) {
    const id = String(req.user._id);
    const assignmentClauses = normalized === ROLES.VETERINARIAN
      ? [{ 'profile.assignedVeterinarianIds': id }, { 'profile.assignedVetIds': id }]
      : [{ 'profile.assignedParaveterinaryIds': id }, { 'profile.assignedParavetIds': id }, { 'profile.assignedParaVeterinaryIds': id }];
    const assigned = await User.find({ role: { $in: ['Farmer', 'farmer'] }, status: 'active', $or: assignmentClauses }).select('_id').lean();
    const ownerIds = assigned.map((farmer) => farmer._id);
    return { collection: COLLECTION, owner: { $in: ownerIds } };
  }
  return null;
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
  const affectedType = clean(body.affectedType || 'single');
  if (!['single', 'multiple', 'herd'].includes(affectedType)) {
    return 'Invalid affected livestock type.';
  }

  if (!body.dateOfDeath) {
    return 'Date of death is required.';
  }

  const deathDate = new Date(`${body.dateOfDeath}T00:00:00`);
  if (Number.isNaN(deathDate.getTime())) {
    return 'Invalid date of death.';
  }

  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (deathDate > today) {
    return 'Date of death cannot be in the future.';
  }

  const numberOfDeaths = Number(body.numberOfDeaths || 1);
  if (!Number.isInteger(numberOfDeaths) || numberOfDeaths < 1) {
    return 'Number of deaths must be a positive whole number.';
  }

  if (affectedType === 'single' && !clean(body.selectedAnimalId)) {
    return 'A registered animal must be selected for a single-animal mortality report.';
  }

  if (affectedType !== 'single') {
    const ids = Array.isArray(body.selectedAnimalIds) ? body.selectedAnimalIds.filter(Boolean) : [];
    if (!ids.length && !clean(body.batchId) && !clean(body.species)) {
      return 'Please provide the affected animal group or species.';
    }
  }

  if (body.evidenceFiles !== undefined && !Array.isArray(body.evidenceFiles)) {
    return 'Evidence files must be an array.';
  }

  return null;
};

const findLivestockForOwner = async (ownerId, ids) => {
  if (!ids.length) return [];

  const objectIds = ids
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const records = await RoleRecord.find({
    owner: ownerId,
    collection: LIVESTOCK_COLLECTION,
    $or: [
      ...(objectIds.length ? [{ _id: { $in: objectIds } }] : []),
      { 'data.id': { $in: ids } },
      { 'data._recordId': { $in: ids } },
      { 'data.tagNumber': { $in: ids } },
      { 'data.billaNumber': { $in: ids } },
      { 'data.tagId': { $in: ids } },
    ],
  }).lean();

  return records;
};

const getFarmSnapshot = async (ownerId, user = null, body = {}) => {
  // 1. Check authoritative Farm model
  const registeredFarm =
    (await Farm.findOne({ owner: ownerId, status: 'active' }).sort({ createdAt: -1 }).lean()) ||
    (await Farm.findOne({ owner: ownerId }).sort({ createdAt: -1 }).lean());

  if (registeredFarm && (registeredFarm.farmName || registeredFarm.village || registeredFarm.district || registeredFarm.state)) {
    return {
      farmName: clean(registeredFarm.farmName),
      village: clean(registeredFarm.village),
      district: clean(registeredFarm.district),
      state: clean(registeredFarm.state),
      address: clean(registeredFarm.address),
      pinCode: clean(registeredFarm.pinCode),
      latitude: registeredFarm.latitude ?? null,
      longitude: registeredFarm.longitude ?? null,
    };
  }

  // 2. Check RoleRecord 'farm' collection
  const roleFarm = await RoleRecord.findOne({
    owner: ownerId,
    collection: 'farm',
  })
    .sort({ createdAt: -1 })
    .lean();

  const roleFarmData = roleFarm?.data || {};
  if (roleFarmData.farmName || roleFarmData.village || roleFarmData.villageArea || roleFarmData.district || roleFarmData.state) {
    return {
      farmName: clean(roleFarmData.farmName),
      village: clean(roleFarmData.village || roleFarmData.villageArea),
      district: clean(roleFarmData.district),
      state: clean(roleFarmData.state),
      address: clean(roleFarmData.address),
      pinCode: clean(roleFarmData.pinCode || roleFarmData.pincode),
      latitude: roleFarmData.latitude ?? null,
      longitude: roleFarmData.longitude ?? null,
    };
  }

  // 3. Check User profile
  const farmerUser = user || (await User.findById(ownerId).select('profile').lean());
  const profile = farmerUser?.profile || {};
  if (profile.farmName || profile.village || profile.villageArea || profile.district || profile.state) {
    return {
      farmName: clean(profile.farmName),
      village: clean(profile.village || profile.villageArea),
      district: clean(profile.district),
      state: clean(profile.state),
      address: clean(profile.address),
      pinCode: clean(profile.pincode || profile.pinCode),
      latitude: profile.latitude ?? null,
      longitude: profile.longitude ?? null,
    };
  }

  // 4. Check payload farm/location if provided
  if (body.farmName || body.village || body.district || body.state || body.farm?.farmName || body.farm?.village) {
    return {
      farmName: clean(body.farmName || body.farm?.farmName),
      village: clean(body.village || body.farm?.village),
      district: clean(body.district || body.farm?.district),
      state: clean(body.state || body.farm?.state),
      address: clean(body.address || body.farm?.address),
      pinCode: clean(body.pinCode || body.pincode || body.farm?.pinCode || body.farm?.pincode),
      latitude: body.latitude ?? body.farm?.latitude ?? null,
      longitude: body.longitude ?? body.farm?.longitude ?? null,
    };
  }

  return {};
};

const createAlert = (report, farm) => ({
  id: `AL-${report.reportId}`,
  title: 'Mortality reported',
  message: `${report.numberOfDeaths} livestock death(s) reported. Veterinary review is required.`,
  description: report.probableCause || 'Cause under investigation',
  type: 'Mortality',
  severity: 'High',
  priority: 'Critical',
  status: 'Unread',
  location: farm.village || report.village || '',
  affectedSpecies: report.species || '',
  reportId: report.reportId,
  date: report.dateOfDeath,
  createdAt: report.createdAt,
  evidence: report.evidenceFiles || [],
});

const createHealthRecord = (report, animals, farm) => ({
  id: `HR-${report.reportId}`,
  caseId: report.reportId,
  recordType: 'Mortality',
  date: report.dateOfDeath,
  time: report.timeOfDeath || '',
  animalId: report.selectedAnimalId || '',
  animalTag:
    report.selectedAnimalTag ||
    animals[0]?.data?.tagNumber ||
    animals[0]?.data?.billaNumber ||
    '',
  animalName: animals[0]?.data?.name || '',
  species: report.species || animals[0]?.data?.species || 'Livestock',
  details: report.additionalNotes || 'Mortality reported by farmer.',
  issue: 'Mortality',
  status: 'Under Investigation',
  suspectedCause: report.probableCause || 'Unknown',
  symptoms: Array.isArray(report.symptoms) ? report.symptoms : [],
  evidence: Array.isArray(report.evidenceFiles) ? report.evidenceFiles : [],
  location: {
    farmName: farm.farmName || '',
    village: farm.village || report.village || '',
    district: farm.district || report.district || '',
    state: farm.state || report.state || '',
    area: report.locationArea || '',
  },
  numberOfDeaths: report.numberOfDeaths,
  reportId: report.reportId,
  createdAt: report.createdAt,
});

// POST /api/mortality/reports
const createMortalityReport = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const normalizedRole = normalizeRole(req.user?.role);
    if (normalizedRole !== ROLES.FARMER) {
      return res.status(403).json({
        success: false,
        message: 'Only farmers can submit mortality reports.',
      });
    }

    if (!isObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Mortality report data must be an object.',
      });
    }

    const validationError = validateReport(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const ownerId = req.user._id;
    const affectedType = clean(req.body.affectedType || 'single');
    const requestedIds = affectedType === 'single'
      ? [clean(req.body.selectedAnimalId)].filter(Boolean)
      : (Array.isArray(req.body.selectedAnimalIds) ? req.body.selectedAnimalIds.map(clean).filter(Boolean) : []);

    const animals = await findLivestockForOwner(ownerId, requestedIds);

    if (affectedType === 'single' && animals.length !== 1) {
      return res.status(404).json({
        success: false,
        message: 'The selected registered animal was not found in your livestock records.',
      });
    }

    if (requestedIds.length && animals.length !== requestedIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more selected animals do not belong to your registered livestock.',
      });
    }

    const farm = await getFarmSnapshot(ownerId, req.user, req.body);
    if (!farm.farmName && !farm.village && !farm.district && !farm.state) {
      return res.status(400).json({
        success: false,
        message: 'Registered farm details were not found. Complete your farm profile before submitting a mortality report.',
      });
    }

    const clientSubmissionId = clean(
      req.body.clientSubmissionId || req.get('Idempotency-Key')
    );

    if (clientSubmissionId) {
      const duplicate = await RoleRecord.findOne({
        owner: ownerId,
        collection: COLLECTION,
        'data.clientSubmissionId': clientSubmissionId,
      }).lean();

      if (duplicate) {
        return res.status(200).json({
          success: true,
          message: 'Mortality report already synchronized.',
          data: { report: toItem(duplicate), duplicate: true },
        });
      }
    }

    // The frontend never owns the official identity. Allocation is atomic in
    // integrationService, so concurrent submissions cannot collide.
    const reportId = await generateCanonicalCaseId();

    const createdAt = new Date().toISOString();
    const evidenceFiles = await normalizeEvidenceFiles(ownerId, req.body.evidenceFiles);

    const report = {
      ...req.body,
      reportId,
      caseId: reportId,
      clientSubmissionId,
      caseStatus: 'REPORTED',
      submittedAt: createdAt,
      createdAt,
      status: 'Submitted',
      reviewStatus: 'Pending Verification',
      farmerId: ownerId.toString(),
      farmerName: clean(req.user.fullName || req.user.name || req.user.email || ''),
      farm: {
        farmName: farm.farmName || '',
        village: farm.village || '',
        district: farm.district || '',
        state: farm.state || '',
        address: farm.address || '',
        pinCode: farm.pinCode || '',
        latitude: farm.latitude ?? null,
        longitude: farm.longitude ?? null,
      },
      evidenceFiles,
      selectedAnimalIds: affectedType === 'single'
        ? [animals[0]?._id?.toString() || req.body.selectedAnimalId]
        : animals.map((animal) => animal._id.toString()),
      selectedAnimalTag: req.body.selectedAnimalTag || animals[0]?.data?.tagNumber || animals[0]?.data?.billaNumber || '',
      species: req.body.species || animals[0]?.data?.species || 'Livestock',
      numberOfDeaths: Number(req.body.numberOfDeaths || 1),
      timeline: [{
        stage: 'Report submitted',
        date: createdAt,
        details: 'Mortality report submitted by farmer.',
        eventKey: `mortality:${reportId}:submitted`,
        caseId: reportId,
        actorId: String(ownerId),
        actorRole: req.user.role,
      }],
    };

    const healthRecord = createHealthRecord(report, animals, farm);
    const alert = createAlert(report, farm);

    const updatedAnimals = [];

    await session.withTransaction(async () => {
      const records = await RoleRecord.insertMany([
        {
          owner: ownerId,
          role: req.user.role,
          collection: COLLECTION,
          data: report,
        },
        {
          owner: ownerId,
          role: req.user.role,
          collection: HEALTH_RECORDS_COLLECTION,
          data: healthRecord,
        },
        {
          owner: ownerId,
          role: req.user.role,
          collection: ALERTS_COLLECTION,
          data: alert,
        },
      ], { session, ordered: true });

      const canonicalFarm = await Farm.findOne({ owner: ownerId })
        .sort({ createdAt: 1 })
        .session(session);

      await createCanonicalCase({
        caseId: reportId,
        owner: ownerId,
        farm: canonicalFarm?._id || null,
        farmId: clean(canonicalFarm?.farmId || ''),
        animalIds: report.selectedAnimalIds,
        source: 'MORTALITY',
        sourceCollection: COLLECTION,
        sourceRecordId: records[0]._id,
        clientSubmissionId,
        status: 'REPORTED',
        priority: report.numberOfDeaths >= 2 ? 'HIGH' : 'MEDIUM',
        species: report.species,
        symptoms: Array.isArray(report.symptoms) ? report.symptoms : [],
        mortalityCount: report.numberOfDeaths,
        geography: {
          state: farm.state || '',
          district: farm.district || '',
          block: clean(req.body.block || req.body.taluka || ''),
          village: farm.village || '',
        },
        location:
          Number.isFinite(Number(farm.longitude)) &&
          Number.isFinite(Number(farm.latitude))
            ? {
                type: 'Point',
                coordinates: [Number(farm.longitude), Number(farm.latitude)],
              }
            : undefined,
        evidenceIds: evidenceFiles.map((item) => item.fileId),
        createdBy: ownerId,
        createdByRole: req.user.role,
        timeline: (report.timeline || []).map((event, index) => ({
          eventId: clean(event.eventKey || event.eventId) || `mortality:${reportId}:${index}`,
          eventType: clean(event.eventType || event.stage || 'MORTALITY_REPORTED').toUpperCase().replace(/[^A-Z0-9_]+/g, '_'),
          stage: clean(event.stage || 'Mortality reported'),
          status: 'REPORTED',
          actor: ownerId,
          actorId: String(ownerId),
          actorRole: req.user.role,
          objectType: 'Case',
          objectId: reportId,
          details: clean(event.details),
          metadata: event.metadata && typeof event.metadata === 'object' ? event.metadata : {},
          occurredAt: event.date && !Number.isNaN(new Date(event.date).valueOf()) ? new Date(event.date) : new Date(),
        })),
        session,
      })

      await bindEvidenceFiles({
        ownerId, evidenceFiles, caseId: reportId, animalIds: report.selectedAnimalIds, session,
      });;

      const animalRecordIds = animals.map((animal) => animal._id);
      if (animalRecordIds.length) {
        const livestockRecords = await RoleRecord.find({
          _id: { $in: animalRecordIds },
          owner: ownerId,
          collection: LIVESTOCK_COLLECTION,
        }).session(session);

        for (const animal of livestockRecords) {
          animal.data = {
            ...(animal.data || {}),
            healthStatus: 'Deceased',
            status: 'deceased',
            lastMortalityReportId: reportId,
            lastHealthUpdate: createdAt,
            updatedAt: createdAt,
          };
          await animal.save({ session });
          updatedAnimals.push(toItem(animal));
        }
      }

      // Also synchronize the real Animal collection when the project has
      // a canonical Animal document for the same livestock. Older role
      // records may not contain animalMongoId, so fall back to animalId/tag.
      for (const roleAnimal of animals) {
        const data = roleAnimal.data || {};
        const animalMongoId = data.animalMongoId;
        const businessAnimalId = data.animalId || data.id || '';
        const tagNumber = data.tagNumber || data.billaNumber || data.tagId || '';

        const realFilter = {
          owner: ownerId,
          $or: [
            ...(mongoose.isValidObjectId(animalMongoId)
              ? [{ _id: animalMongoId }]
              : []),
            ...(businessAnimalId ? [{ animalId: businessAnimalId }] : []),
            ...(tagNumber ? [{ tagNumber }] : []),
          ],
        };

        if (realFilter.$or.length) {
          await Animal.updateMany(
            realFilter,
            {
              $set: {
                healthStatus: 'Deceased',
                status: 'deceased',
              },
            },
            { session }
          );
        }
      }

    });

    const saved = await RoleRecord.findOne({
      owner: ownerId,
      collection: COLLECTION,
      'data.reportId': reportId,
    }).lean();

    for (const animalId of report.selectedAnimalIds) {
      await createHealthEvent({
        ownerId,
        actor: req.user,
        caseId: reportId,
        animalId,
        eventType: 'MORTALITY_REPORT',
        severity: report.numberOfDeaths >= 2 ? 'CRITICAL' : 'HIGH',
        payload: {
          numberOfDeaths: report.numberOfDeaths,
          probableCause: report.probableCause || '',
          symptoms: report.symptoms || [],
        },
      });
    }

    let risk = null;
    try {
      risk = await evaluateRisk({
        caseId: reportId,
        ownerId,
        animalId: report.selectedAnimalIds[0] || '',
        symptoms: report.symptoms || [],
        mortalityCount: report.numberOfDeaths,
        trigger: 'MORTALITY_REPORT',
        actor: req.user,
      });
    } catch (riskError) {
      // Mortality remains authoritative evidence if the ranking engine is
      // temporarily unavailable. The failure is visible in server logs.
      console.warn('Mortality risk evaluation failed:', riskError.message);
    }

    const farmerDoc = await User.findById(ownerId).select('_id role fullName profile').lean();
    const assignedVetIds = Array.isArray(farmerDoc?.profile?.assignedVeterinarianIds) ? farmerDoc.profile.assignedVeterinarianIds : [];
    const assignedParaIds = Array.isArray(farmerDoc?.profile?.assignedParaveterinaryIds) ? farmerDoc.profile.assignedParaveterinaryIds : [];
    const highRisk = Number(report.numberOfDeaths || 0) >= 2 || ['unknown', 'infectious', 'sudden'].some((term) => String(report.probableCause || '').toLowerCase().includes(term));
    const notifications = [
      ...assignedVetIds.map((id) => writeNotification(id, { type: 'Mortality', title: 'Mortality report requires review', message: `${report.numberOfDeaths} death(s) reported under ${reportId}.`, severity: 'High', relatedTo: reportId, notificationKey: `vet-mortality:${reportId}` })),
      ...assignedParaIds.map((id) => writeNotification(id, { type: 'Mortality', title: 'Mortality report recorded', message: `Farmer reported mortality under ${reportId}.`, severity: 'High', relatedTo: reportId, notificationKey: `para-mortality:${reportId}` })),
    ];
    if (highRisk) {
      const govQuery = { role: { $in: ['Government Veterinary Authority', 'government_veterinary_authority', 'government', 'support_authority'] }, status: 'active' };
      if (farm.state) govQuery['profile.state'] = new RegExp(`^${escapeRegex(farm.state)}$`, 'i');
      if (farm.district) govQuery['profile.district'] = new RegExp(`^${escapeRegex(farm.district)}$`, 'i');
      const authorities = await User.find(govQuery).select('_id role fullName').limit(30).lean();
      notifications.push(...authorities.map((authority) => writeNotification(authority, { type: 'High-risk Mortality', title: 'Mortality surveillance signal', message: `${report.numberOfDeaths} death(s) reported in ${farm.village || farm.district || 'your jurisdiction'} (${reportId}).`, severity: 'Critical', relatedTo: reportId, notificationKey: `gov-mortality:${reportId}` })));
    }
    await Promise.all([writeAudit(req.user, 'MORTALITY_REPORTED', { reportId, numberOfDeaths: report.numberOfDeaths, animalIds: report.selectedAnimalIds, highRisk }, 'Mortality'), ...notifications]);

    return res.status(201).json({
      success: true,
      message: 'Mortality report submitted successfully.',
      data: {
        report: saved ? toItem(saved) : report,
        healthRecord,
        alert,
        updatedAnimals,
        risk,
      },
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

// GET /api/mortality/reports
const listMortalityReports = async (req, res, next) => {
  try {
    const query = await getReportQuery(req);
    if (!query) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access mortality reports.',
      });
    }

    const reports = await RoleRecord.find(query)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: 'Mortality reports fetched successfully.',
      data: {
        items: reports.map(toItem),
        count: reports.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/mortality/reports/:reportId
const getMortalityReport = async (req, res, next) => {
  try {
    const query = await getReportQuery(req);
    if (!query) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access mortality reports.',
      });
    }

    const report = await RoleRecord.findOne({
      ...query,
      'data.reportId': req.params.reportId,
    }).lean();

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Mortality report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Mortality report fetched successfully.',
      data: { report: toItem(report) },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMortalityReport,
  listMortalityReports,
  getMortalityReport,
};
