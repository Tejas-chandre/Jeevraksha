const mongoose = require('mongoose');
const User = require('../models/User');
const RoleRecord = require('../models/RoleRecord');
const Farm = require('../models/Farm');
const VeterinaryAssistanceRequest = require('../models/VeterinaryAssistanceRequest');
const Vaccination = require('../models/Vaccination');
const Sample = require('../models/Sample');
const { normalizeRole, ROLES } = require('../utils/roles');
const {
  appendTimelineEvent,
  nextSampleId,
  resolveLaboratory,
  syncClinicalVaccination,
  writeAudit,
  writeNotification,
  locationScore,
  locationOf,
  haversineKm,
} = require('../services/integrationService');
const { ensureCaseFromLegacy } = require('../services/v2/caseService');

const COLLECTIONS = [
  'cases', 'animals', 'diagnoses', 'lab_samples', 'vaccinations',
  'mortality', 'surveillance', 'alerts', 'followups', 'advisories', 'profile_settings',
];

const clean = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());
const lower = (v) => clean(v).toLowerCase();

const toItem = (record) => ({
  id: record._id.toString(),
  ...(record.data || {}),
  _recordId: record._id.toString(),
  _ownerId: record.owner?.toString?.() || String(record.owner || ''),
  _createdAt: record.createdAt,
  _updatedAt: record.updatedAt,
});

const profileOf = (user) => user?.profile || {};

const regionOfVet = (vet) => {
  const p = profileOf(vet);
  return {
    state: lower(p.state || vet.state),
    district: lower(p.district || vet.district),
    taluka: lower(p.taluka || p.tehsil || p.block),
    village: lower(p.village || p.villageArea || p.villageCity),
  };
};

const reportLocation = (data) => {
  const loc = data?.location || data?.farm || {};
  return {
    state: lower(loc.state || data?.state),
    district: lower(loc.district || data?.district),
    taluka: lower(loc.taluka || loc.tehsil || loc.block || data?.taluka || data?.tehsil || data?.block),
    village: lower(loc.village || loc.villageArea || data?.village || data?.villageArea),
  };
};

const matchesRegion = (data, region) => {
  const loc = reportLocation(data);
  if (region.village && loc.village) return region.village === loc.village && (!region.district || !loc.district || region.district === loc.district);
  if (region.taluka && loc.taluka) return region.taluka === loc.taluka && (!region.district || !loc.district || region.district === loc.district);
  if (region.district && loc.district) return region.district === loc.district;
  if (region.state && loc.state) return region.state === loc.state;
  return false;
};

const findFarmersInRegion = async (region) => {
  // Never expose the entire national farmer registry to a veterinarian.
  // A jurisdiction is required for cross-role farmer/livestock visibility.
  if (!region.state && !region.district && !region.taluka && !region.village) return [];

  const filter = { role: { $in: ['Farmer', 'farmer'] }, status: 'active' };
  if (region.state) filter['profile.state'] = new RegExp(`^${escapeRegex(region.state)}$`, 'i');
  if (region.district) filter['profile.district'] = new RegExp(`^${escapeRegex(region.district)}$`, 'i');
  if (region.taluka) {
    filter.$or = [
      { 'profile.taluka': new RegExp(`^${escapeRegex(region.taluka)}$`, 'i') },
      { 'profile.tehsil': new RegExp(`^${escapeRegex(region.taluka)}$`, 'i') },
      { 'profile.block': new RegExp(`^${escapeRegex(region.taluka)}$`, 'i') },
    ];
  }
  if (region.village) filter['profile.villageArea'] = new RegExp(`^${escapeRegex(region.village)}$`, 'i');
  return User.find(filter).select('_id fullName mobile profile').lean();
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


const assignedVeterinarianIdsOf = (farmer) => {
  const values = farmer?.profile?.assignedVeterinarianIds || farmer?.profile?.assignedVetIds || [];
  return Array.isArray(values) ? values.map(String).filter(Boolean) : [];
};

const getAccessibleFarmer = async (vet, farmerId) => {
  if (!mongoose.isValidObjectId(farmerId)) return null;
  const farmer = await User.findOne({
    _id: farmerId,
    role: { $in: ['Farmer', 'farmer'] },
    status: 'active',
  }).select('_id fullName mobile profile').lean();
  if (!farmer) return null;

  const explicitlyAssigned = assignedVeterinarianIdsOf(farmer).includes(String(vet._id));
  if (explicitlyAssigned) return farmer;

  const region = regionOfVet(vet);
  if (matchesRegion(farmer.profile || {}, region)) return farmer;

  const farms = await Farm.find({ owner: farmer._id, status: 'active' }).lean();
  if (farms.some((farm) => matchesRegion(farm, region))) return farmer;
  return null;
};

const notifyGovernmentEscalation = async (actor, report, caseData) => {
  const loc = reportLocation(caseData);
  const authorities = await User.find({
    role: { $in: ['Government Veterinary Authority', 'government_veterinary_authority', 'government', 'support_authority'] },
    status: 'active',
  }).select('_id fullName role profile').limit(250).lean();

  const relevant = authorities.filter((authority) => {
    const p = authority.profile || {};
    const scope = {
      state: lower(p.state),
      district: lower(p.district),
      taluka: lower(p.taluka || p.block || p.tehsil),
      village: lower(p.village || p.villageArea),
    };
    // Broad state/district authorities may intentionally omit lower levels,
    // but a configured scope must match the case. Missing case location never
    // becomes an automatic match for a scoped authority.
    if (scope.state && (!loc.state || scope.state !== loc.state)) return false;
    if (scope.district && (!loc.district || scope.district !== loc.district)) return false;
    if (scope.taluka && (!loc.taluka || scope.taluka !== loc.taluka)) return false;
    if (scope.village && (!loc.village || scope.village !== loc.village)) return false;
    return true;
  });

  const caseId = clean(caseData.caseId);
  await Promise.all(relevant.map((authority) => writeNotification(authority, {
    notificationKey: `government-case-escalation:${caseId}`,
    title: 'Livestock health case escalated',
    message: `Case ${caseId} was escalated by ${actor.fullName || 'the assigned veterinarian'} for surveillance review.`,
    type: 'Government Escalation',
    severity: 'Critical',
    priority: 'Critical',
    caseId,
    location: [caseData.location?.village, caseData.location?.district, caseData.location?.state].filter(Boolean).join(', '),
  })));
  return relevant.length;
};

const assignFarmer = async (req, res, next) => {
  try {
    const farmerId = String(req.params.farmerId || '');
    if (!mongoose.isValidObjectId(farmerId)) {
      return res.status(400).json({ success: false, message: 'Invalid farmer ID.' });
    }

    const accessible = await getAccessibleFarmer(req.user, farmerId);
    if (!accessible) {
      return res.status(403).json({ success: false, message: 'Farmer is outside your authorized jurisdiction.' });
    }
    const farmer = await User.findOne({
      _id: farmerId,
      role: { $in: ['Farmer', 'farmer'] },
      status: 'active',
    });
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });

    const current = Array.isArray(farmer.profile?.assignedVeterinarianIds)
      ? farmer.profile.assignedVeterinarianIds.map(String)
      : [];
    if (!current.includes(String(req.user._id))) current.push(String(req.user._id));

    farmer.profile = {
      ...(farmer.profile || {}),
      assignedVeterinarianIds: [...new Set(current)],
    };
    await farmer.save();
    await Promise.all([
      writeAudit(req.user, 'FARMER_ASSIGNED_TO_VETERINARIAN', { farmerId, veterinarianId: String(req.user._id) }, 'Veterinarian'),
      writeNotification(farmer, {
        notificationKey: `vet-assigned:${farmerId}:${req.user._id}`,
        title: 'Veterinarian assigned',
        message: `${req.user.fullName} is now connected to your livestock-health care workflow.`,
        type: 'Veterinarian Assigned',
        priority: 'Info',
      }),
    ]);

    return res.json({
      success: true,
      message: 'Farmer assigned to veterinarian successfully.',
      data: {
        farmerId: String(farmer._id),
        veterinarianId: String(req.user._id),
        assigned: true,
      },
    });
  } catch (error) { next(error); }
};

const unassignFarmer = async (req, res, next) => {
  try {
    const farmerId = String(req.params.farmerId || '');
    if (!mongoose.isValidObjectId(farmerId)) {
      return res.status(400).json({ success: false, message: 'Invalid farmer ID.' });
    }
    const farmer = await User.findOne({
      _id: farmerId,
      role: { $in: ['Farmer', 'farmer'] },
    });
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer not found.' });

    const ids = Array.isArray(farmer.profile?.assignedVeterinarianIds)
      ? farmer.profile.assignedVeterinarianIds.map(String).filter((id) => id !== String(req.user._id))
      : [];
    farmer.profile = { ...(farmer.profile || {}), assignedVeterinarianIds: ids };
    await farmer.save();

    return res.json({ success: true, message: 'Farmer unassigned successfully.', data: { farmerId, assigned: false } });
  } catch (error) { next(error); }
};

const mirrorClinicalRecordsToFarmer = async (req, res, next) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 500) : [];
    const collection = clean(req.body?.collection);
    const allowed = new Set(['diagnoses', 'lab_samples', 'vaccinations', 'mortality', 'surveillance', 'followups', 'advisories', 'alerts']);
    if (!allowed.has(collection)) return res.status(400).json({ success: false, message: 'Unsupported clinical collection.' });

    const mirrored = [];
    const rejected = [];
    for (const original of items) {
      if (!original || typeof original !== 'object') continue;
      let item = { ...original };
      const farmerId = clean(item.farmerId || item.ownerId || item._sourceOwnerId);
      if (!mongoose.isValidObjectId(farmerId)) {
        rejected.push({ id: clean(item.id), reason: 'Missing valid farmer relationship.' });
        continue;
      }
      const farmer = await getAccessibleFarmer(req.user, farmerId);
      if (!farmer) {
        rejected.push({ id: clean(item.id), reason: 'Farmer is outside the veterinarian authorization scope.' });
        continue;
      }

      const sourceId = clean(item.id || item._recordId || item.caseId);
      const caseId = clean(item.caseId);
      const requiresCanonicalCase = ['diagnoses', 'lab_samples', 'followups'].includes(collection);
      const caseRecord = caseId
        ? await RoleRecord.findOne({ owner: farmer._id, collection: 'health_reports', 'data.caseId': caseId })
        : null;
      if (requiresCanonicalCase && !caseRecord) {
        rejected.push({ id: sourceId, reason: 'Canonical Farmer health case was not found.' });
        if (sourceId) {
          await RoleRecord.deleteMany({ owner: req.user._id, collection, $or: [{ 'data.id': sourceId }, { 'data._recordId': sourceId }] });
        }
        continue;
      }

      const now = new Date().toISOString();
      if (collection === 'lab_samples') {
        const caseData = caseRecord?.data || {};
        const lab = await resolveLaboratory({
          requestedLabId: item.laboratoryId,
          requestedLabName: item.labName || item.destinationLab || item.laboratoryName,
          location: caseData.location || item.location || {},
        });
        if (!lab) {
          rejected.push({ id: sourceId, reason: 'No active laboratory is available for this case jurisdiction.' });
          continue;
        }
        const sampleId = clean(item.sampleId) || await nextSampleId(caseId);
        item = {
          ...item,
          id: sampleId,
          sampleId,
          caseId,
          farmerId: String(farmer._id),
          farmerName: farmer.fullName || '',
          farmId: clean(caseData.farmId),
          animalId: clean(item.animalId || caseData.selectedAnimalIds?.[0]),
          veterinarianId: String(req.user._id),
          veterinarianName: req.user.fullName,
          paraveterinaryId: clean(caseData.assignedParaveterinaryId),
          laboratoryId: String(lab._id),
          laboratoryName: lab.profile?.laboratoryName || lab.profile?.labName || lab.fullName,
          destinationLab: lab.profile?.laboratoryName || lab.profile?.labName || lab.fullName,
          collectionDate: item.collectionDate || item.date || now,
          status: 'Sent to Laboratory',
          location: caseData.location || item.location || {},
          updatedAt: now,
        };
        await RoleRecord.findOneAndUpdate(
          { owner: req.user._id, collection: 'lab_samples', $or: [{ 'data.id': sourceId }, { 'data.caseId': caseId, 'data.sampleId': sampleId }] },
          { $set: { owner: req.user._id, role: req.user.role, collection: 'lab_samples', data: item } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // Ensure canonical Sample model is created/updated for Laboratory pipeline
        const existingSample = await Sample.findOne({ sampleId });
        if (!existingSample) {
          await Sample.create({
            sampleId,
            caseId,
            owner: farmer._id,
            animalId: clean(item.animalId || caseData.selectedAnimalIds?.[0] || 'ANIMAL-1'),
            species: clean(item.species || caseData.species || 'Livestock'),
            sampleType: clean(item.sampleType || 'Diagnostic Sample'),
            status: 'RECEIVED',
            collector: req.user._id,
            laboratory: lab._id,
            collectionDate: item.collectionDate ? new Date(item.collectionDate) : new Date(),
            testRequired: clean(item.testRequired || item.testRequested || 'Diagnostic Analysis'),
            notes: clean(item.notes || item.details),
            custodyEvents: [
              {
                eventId: `CUST-${Date.now()}`,
                action: 'COLLECTED',
                actor: req.user._id,
                actorRole: req.user.role,
                actorName: req.user.fullName,
                timestamp: new Date(),
                location: clean(item.location?.village || item.location?.district),
                notes: clean(item.notes || 'Referred by veterinarian'),
              },
              {
                eventId: `CUST-${Date.now() + 1}`,
                action: 'RECEIVED',
                actor: lab._id,
                actorRole: lab.role,
                actorName: clean(lab.profile?.laboratoryName || lab.fullName),
                timestamp: new Date(),
                location: clean(lab.profile?.district || lab.fullName),
                notes: 'Referred and received by laboratory',
              },
            ],
          });
        } else {
          existingSample.laboratory = lab._id;
          existingSample.status = 'RECEIVED';
          await existingSample.save();
        }

        const cd = caseRecord.data || {};
        cd.sampleRequired = true;
        cd.sampleId = sampleId;
        cd.labSampleId = sampleId;
        cd.laboratoryId = String(lab._id);
        cd.laboratoryName = item.laboratoryName;
        cd.labStatus = 'Sent to Laboratory';
        cd.status = lower(cd.status) === 'resolved' ? cd.status : 'Sample Sent to Laboratory';
        appendTimelineEvent(cd, {
          stage: 'Sample Sent to Laboratory',
          eventKey: `case:${caseId}:sample:${sampleId}:sent`,
          details: `${item.sampleType || 'Diagnostic'} sample sent to ${item.laboratoryName}.`,
          caseId,
          sampleId,
          actorId: String(req.user._id),
          actorRole: req.user.role,
          date: now,
        });
        caseRecord.data = cd;
        await caseRecord.save();
        await writeNotification(lab, {
          notificationKey: `lab-sample:${sampleId}`,
          title: 'Diagnostic sample incoming',
          message: `Sample ${sampleId} for case ${caseId} was referred by ${req.user.fullName}.`,
          type: 'Sample Received',
          priority: item.priority || 'Medium',
          caseId,
          sampleId,
        });
      }

      if (collection === 'vaccinations') {
        const synced = await syncClinicalVaccination({ farmerId, actor: req.user, item, sourceCollection: collection });
        if (!synced) rejected.push({ id: sourceId, reason: 'Vaccination could not be linked to a registered Farmer animal.' });
      }

      if (caseRecord && collection === 'diagnoses') {
        const cd = caseRecord.data || {};
        cd.diagnosis = clean(item.diagnosis || item.suspectedCondition || cd.diagnosis);
        cd.suspectedCondition = clean(item.suspectedCondition || item.diagnosis || cd.suspectedCondition);
        cd.prescriptionDetails = clean(item.prescriptionDetails || item.medicine || cd.prescriptionDetails);
        cd.treatment = clean(item.treatment || item.medicine || item.prescriptionDetails || cd.treatment);
        cd.status = item.status || cd.status || 'Treatment';
        cd.veterinarianId = String(req.user._id);
        cd.veterinarianName = req.user.fullName;
        appendTimelineEvent(cd, {
          stage: 'Treatment',
          eventKey: `case:${caseId}:diagnosis:${sourceId}`,
          details: [cd.diagnosis, cd.prescriptionDetails].filter(Boolean).join(' | ') || 'Veterinary diagnosis/treatment recorded.',
          caseId,
          actorId: String(req.user._id),
          actorRole: req.user.role,
          date: now,
        });
        caseRecord.data = cd;
        await caseRecord.save();
      }

      if (caseRecord && collection === 'followups') {
        const cd = caseRecord.data || {};
        const followStatus = clean(item.status || item.outcome || 'Follow-up');
        cd.followUpStatus = followStatus;
        cd.followUpDate = item.date || item.followupDate || item.scheduledDate || now;
        if (['resolved', 'closed', 'completed'].includes(lower(followStatus))) {
          cd.status = 'Resolved';
          cd.finalVeterinaryDecision = clean(item.notes || item.details || cd.finalVeterinaryDecision || cd.treatment || cd.diagnosis);
        }
        appendTimelineEvent(cd, {
          stage: lower(cd.status) === 'resolved' ? 'Resolved' : 'Follow-up',
          eventKey: `case:${caseId}:followup:${sourceId}`,
          details: clean(item.notes || item.details || item.outcome || `Follow-up status: ${followStatus}`),
          caseId,
          actorId: String(req.user._id),
          actorRole: req.user.role,
          date: cd.followUpDate,
        });
        caseRecord.data = cd;
        await caseRecord.save();
      }

      const recordTypeMap = {
        diagnoses: 'Veterinary Diagnosis', lab_samples: 'Laboratory Referral', vaccinations: 'Veterinary Vaccination',
        mortality: 'Veterinary Mortality Review', surveillance: 'Disease Surveillance', followups: 'Veterinary Follow-up',
        advisories: 'Veterinary Advisory', alerts: 'Veterinary Alert',
      };
      const data = {
        id: `VET-${collection}-${sourceId || Date.now()}`,
        caseId: caseId || '',
        farmerId,
        farmerName: farmer.fullName,
        farmId: clean(item.farmId || caseRecord?.data?.farmId),
        animalId: item.animalId || '',
        animalName: item.animalName || item.name || '',
        species: item.species || item.animalType || '',
        recordType: recordTypeMap[collection],
        issue: item.reportedIssue || item.diagnosis || item.disease || item.testRequested || item.title || recordTypeMap[collection],
        diagnosis: item.diagnosis || item.suspectedCondition || '',
        doctor: req.user.fullName,
        veterinarianName: req.user.fullName,
        veterinarianId: String(req.user._id),
        recordedBy: 'Veterinarian',
        status: item.status || 'Reviewed',
        reviewStatus: 'Reviewed by Veterinarian',
        details: item.notes || item.prescriptionDetails || item.result || item.description || '',
        prescriptionDetails: item.prescriptionDetails || item.medicine || '',
        sampleId: clean(item.sampleId),
        sampleType: item.sampleType || '',
        laboratoryId: clean(item.laboratoryId),
        laboratoryName: clean(item.laboratoryName || item.destinationLab),
        labStatus: item.status || '',
        labResult: item.result || '',
        vaccineName: item.vaccineName || item.disease || item.title || '',
        date: item.date || item.scheduledDate || item.prescribedDate || item.dispatchedDate || new Date().toISOString().slice(0, 10),
        nextDueDate: item.nextDueDate || '',
        dueDate: item.dueDate || '',
        createdAt: item.createdAt || now,
        updatedAt: now,
        veterinarySourceCollection: collection,
        veterinarySourceId: sourceId,
      };
      await RoleRecord.findOneAndUpdate(
        {
          owner: farmer._id,
          collection: 'health_records',
          'data.veterinarianId': String(req.user._id),
          'data.veterinarySourceCollection': collection,
          'data.veterinarySourceId': sourceId || data.id,
        },
        { $set: { owner: farmer._id, role: farmer.role, collection: 'health_records', data } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      mirrored.push(data);

      await writeAudit(req.user, 'VETERINARY_RECORD_SAVED', { collection, sourceId, caseId, farmerId }, 'Veterinarian');
      if (['diagnoses', 'lab_samples', 'vaccinations', 'followups'].includes(collection)) {
        await writeNotification(farmer, {
          notificationKey: `vet-record:${collection}:${sourceId || caseId}`,
          title: collection === 'lab_samples' ? 'Sample referred to laboratory' : collection === 'followups' ? 'Follow-up updated' : collection === 'vaccinations' ? 'Vaccination updated' : 'Treatment updated',
          message: caseId ? `Case ${caseId} has a new ${recordTypeMap[collection].toLowerCase()} update.` : `Your ${recordTypeMap[collection].toLowerCase()} record was updated.`,
          type: recordTypeMap[collection],
          priority: 'Info',
          caseId,
          sampleId: clean(item.sampleId),
        });
      }
    }

    return res.json({
      success: true,
      message: 'Veterinary records reconciled with Farmer records.',
      data: { count: mirrored.length, items: mirrored, rejected },
    });
  } catch (error) { next(error); }
};
const getFarmerReportsForVet = async (vet) => {
  const veterinarianId = String(vet._id);

  // Farmers explicitly assigned to this veterinarian
  const assignedFarmers = await User.find({
    role: { $in: ['Farmer', 'farmer'] },
    status: 'active',
    'profile.assignedVeterinarianIds': veterinarianId,
  }).select('_id').lean();

  const assignedFarmerIds = assignedFarmers.map((farmer) => farmer._id);

  // Health reports belonging to assigned farmers
  const farmerReports = assignedFarmerIds.length
    ? await RoleRecord.find({
        owner: { $in: assignedFarmerIds },
        collection: 'health_reports',
      }).sort({ createdAt: -1 }).lean()
    : [];

  // Reports explicitly assigned to this veterinarian
  const explicitlyAssignedReports = await RoleRecord.find({
    collection: 'health_reports',
    $or: [
      { 'data.assignedVeterinarianId': veterinarianId },
      { 'data.assignedVetId': veterinarianId },
    ],
  }).sort({ createdAt: -1 }).lean();

  // Merge without duplicates
  const seen = new Set();
  const reports = [];

  for (const report of [...farmerReports, ...explicitlyAssignedReports]) {
    const reportId = String(report._id);

    if (seen.has(reportId)) continue;
    seen.add(reportId);

    // If report has an explicit veterinarian assignment,
    // only that veterinarian can see it.
    const explicitVetId = clean(
      report.data?.assignedVeterinarianId ||
      report.data?.assignedVetId
    );

    if (explicitVetId && explicitVetId !== veterinarianId) {
      continue;
    }

    reports.push(report);
  }

  return reports;
};
const isHealthReportAssignedToVet = (report, veterinarianId) => {
  const data = report?.data || {};
  return clean(data.assignedVeterinarianId || data.assignedVetId) === String(veterinarianId);
};

const getFarmerMortalityForVet = async (vet) => {
  // Mirror the same strict assignment-only policy as getFarmerReportsForVet.
  const assignedFarmers = await User.find({
    role: { $in: ['Farmer', 'farmer'] },
    status: 'active',
    'profile.assignedVeterinarianIds': String(vet._id),
  }).select('_id').lean();
  const assignedFarmerIds = assignedFarmers.map((f) => f._id);
  const assignedFarmerIdSet = new Set(assignedFarmers.map((f) => String(f._id)));

  const [farmerReports, explicitReports] = await Promise.all([
    assignedFarmerIds.length
      ? RoleRecord.find({ owner: { $in: assignedFarmerIds }, collection: 'mortality_reports' }).sort({ createdAt: -1 }).lean()
      : Promise.resolve([]),
    RoleRecord.find({
      collection: 'mortality_reports',
      $or: [
        { 'data.assignedVetId': String(vet._id) },
        { 'data.assignedVeterinarianId': String(vet._id) },
      ],
    }).sort({ createdAt: -1 }).lean(),
  ]);

  const seen = new Set();
  const merged = [];
  for (const r of [...farmerReports, ...explicitReports]) {
    const key = String(r._id);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!assignedFarmerIdSet.has(String(r.owner))) {
      const d = r.data || {};
      const explicit = clean(d.assignedVetId || d.assignedVeterinarianId);
      if (explicit && explicit !== String(vet._id)) continue;
    }
    merged.push(r);
  }
  return merged;
};

const firstAnimalForReport = async (report) => {
  const ids = Array.isArray(report?.data?.selectedAnimalIds) ? report.data.selectedAnimalIds.filter(Boolean) : [];
  if (!ids.length || !mongoose.isValidObjectId(report.owner)) return null;
  const objectIds = ids.filter(mongoose.isValidObjectId).map((id) => new mongoose.Types.ObjectId(id));
  const clauses = [
    { _id: { $in: objectIds } },
    { 'data.id': { $in: ids } },
    { 'data.animalId': { $in: ids } },
    { 'data.tagNumber': { $in: ids } },
  ];
  return RoleRecord.findOne({ owner: report.owner, collection: 'livestock', $or: clauses }).lean();
};

const mapHealthReportToCase = async (report) => {
  const d = report.data || {};
  const canonical = clean(d.caseId)
    ? null
    : await ensureCaseFromLegacy(await RoleRecord.findById(report._id));
  const officialCaseId = clean(d.caseId) || canonical?.caseId || '';
  const animal = await firstAnimalForReport(report);
  const a = animal?.data || {};
  const symptoms = Array.isArray(d.symptoms)
    ? d.symptoms.map((s) => typeof s === 'string' ? s : s?.label || s?.id || '').filter(Boolean)
    : [];
  const loc = reportLocation(d);
  const assignedVetId = clean(d.assignedVetId || d.assignedVeterinarianId);
  const timeline = Array.isArray(d.timeline) ? d.timeline : [
    { stage: 'Reported', date: d.submittedAt || d.createdAt || report.createdAt, details: 'Health issue reported by farmer.' },
    ...(assignedVetId ? [{ stage: 'Veterinary Review', date: d.assignedAt || report.updatedAt, details: 'Case assigned for veterinary review.' }] : []),
  ];
  return {
    id: officialCaseId,
    caseId: officialCaseId,
    farmerName: clean(d.farmerName),
    farmerId: String(report.owner),
    village: loc.village,
    district: loc.district,
    state: loc.state,
    taluka: loc.taluka,
    animalId: clean(a.animalId || a.id || a.tagNumber || d.selectedAnimalIds?.[0] || ''),
    animalName: clean(a.name),
    species: clean(a.species || d.groupCategory || 'Livestock'),
    reportedIssue: clean(d.otherSymptomText || d.additionalInfo || symptoms.join(', ') || 'Health issue reported'),
    symptoms,
    severity: clean(d.severity),
    priority: d.severity === 'severe' ? 'Critical' : d.severity === 'moderate' ? 'High' : 'Medium',
    source: 'Farmer Report',
    triageResult: d.reviewStatus || 'Pending Verification',
    status: clean(d.status || 'Submitted'),
    assignedDate: d.assignedAt || d.submittedAt || report.createdAt,
    assignedVet: clean(d.assignedVetName || ''),
    assignedVetId: assignedVetId || '',
    clinicalAssessment: clean(d.clinicalAssessment),
    suspectedCondition: clean(d.suspectedCondition || d.diagnosis),
    prescriptionDetails: clean(d.prescriptionDetails || d.treatment),
    sampleType: clean(d.sampleType),
    sampleRequired: Boolean(d.sampleRequired),
    sampleId: clean(d.sampleId || d.labSampleId),
    laboratoryId: clean(d.laboratoryId),
    laboratoryName: clean(d.laboratoryName),
    labStatus: clean(d.labStatus),
    labResult: clean(d.labResult),
    labReportId: clean(d.labReportId),
    assignedParaveterinaryId: clean(d.assignedParaveterinaryId || d.assignedParavetId),
    assignedParaveterinaryName: clean(d.assignedParaveterinaryName || d.assignedParavetName),
    fieldVisitStatus: clean(d.fieldVisitStatus || d.visitStatus),
    fieldAssessment: clean(d.fieldAssessment || d.paraveterinaryAssessment),
    furtherInvestigationRequired: Boolean(d.furtherInvestigationRequired),
    finalVeterinaryDecision: clean(d.finalVeterinaryDecision),
    timeline,
    evidence: Array.isArray(d.evidenceFiles) ? d.evidenceFiles : [],
    _sourceOwnerId: String(report.owner),
    _sourceRecordId: String(report._id),
    _sourceCollection: 'health_reports',
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
};

const serializeAssistance = (r) => ({
  id: r._id.toString(),
  requestId: r._id.toString(),
  farmerId: r.owner?.toString?.() || String(r.owner || ''),
  animalId: r.animalId,
  animalName: r.animalName,
  species: r.species,
  healthIssue: r.healthIssue,
  description: r.description,
  assistanceType: r.assistanceType,
  location: r.location || '',
  locationDetails: r.locationDetails || {},
  requestedDate: r.requestedDate,
  preferredTime: r.preferredTime,
  notes: r.notes,
  status: r.status,
  assignedProfessional: r.assignedProfessional?.toString?.() || '',
  assignedProfessionalName: r.assignedProfessionalName,
  assignedProfessionalRole: r.assignedProfessionalRole,
  assignedProfessionalPhone: r.assignedProfessionalPhone,
  emergency: r.emergency,
  assignmentNote: r.assignmentNote,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const hydrate = async (req, res, next) => {
  try {
    const vet = req.user;
    const region = regionOfVet(vet);
    const healthReports = await getFarmerReportsForVet(vet);
    const mortalityReports = await getFarmerMortalityForVet(vet);
    const cases = await Promise.all(healthReports.map(mapHealthReportToCase));

    // Older farmer reports may not have stored farmerName. Resolve the owner
    // from MongoDB so the veterinarian never sees a misleading "Unknown Farmer".
    const reportOwnerIds = [...new Set(healthReports.map((r) => String(r.owner || '')).filter((id) => mongoose.isValidObjectId(id)))];
    const reportOwners = reportOwnerIds.length
      ? await User.find({ _id: { $in: reportOwnerIds } }).select('_id fullName mobile profile').lean()
      : [];
    const reportOwnerMap = new Map(reportOwners.map((f) => [String(f._id), f]));
    cases.forEach((item) => {
      if (item.farmerName) return;
      const farmer = reportOwnerMap.get(String(item.farmerId));
      if (farmer) {
        item.farmerName = farmer.fullName || '';
        item.farmerPhone = farmer.mobile || '';
        item.village = item.village || farmer.profile?.village || farmer.profile?.villageArea || '';
        item.district = item.district || farmer.profile?.district || '';
        item.state = item.state || farmer.profile?.state || '';
      }
    });

    const owned = await RoleRecord.find({ owner: vet._id, collection: { $in: COLLECTIONS } }).sort({ createdAt: -1 }).lean();
    const byCollection = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
    owned.forEach((r) => byCollection[r.collection].push(toItem(r)));

    // Real farmer livestock in the veterinarian's jurisdiction.
    const regionalFarmers = await findFarmersInRegion(region);
    const explicitlyAssignedFarmers = await User.find({
      role: { $in: ['Farmer', 'farmer'] },
      status: 'active',
      'profile.assignedVeterinarianIds': String(vet._id),
    }).select('_id fullName mobile profile').lean();
    const farmerMap = new Map([...regionalFarmers, ...explicitlyAssignedFarmers].map((f) => [String(f._id), f]));
    const farmers = [...farmerMap.values()];
    const farmerIds = farmers.map((f) => f._id);
    let animals = [];
    if (farmerIds.length) {
      const livestock = await RoleRecord.find({ owner: { $in: farmerIds }, collection: 'livestock' }).sort({ createdAt: -1 }).lean();
      animals = livestock.filter((r) => {
        const d = r.data || {};
        if (['deceased', 'Deceased'].includes(d.status) || ['deceased', 'Deceased'].includes(d.healthStatus)) return false;
        const farmer = farmers.find((f) => String(f._id) === String(r.owner));
        const p = profileOf(farmer);
        const dState = lower(d.state || p.state);
        const dDistrict = lower(d.district || p.district);
        return (!region.state || !dState || region.state === dState) && (!region.district || !dDistrict || region.district === dDistrict);
      }).map((r) => {
        const d = r.data || {};
        const farmer = farmers.find((f) => String(f._id) === String(r.owner));
        const p = profileOf(farmer);
        return {
          id: r._id.toString(),
          animalId: clean(d.animalId || d.id || d.tagNumber || r._id),
          name: clean(d.name),
          species: clean(d.species || d.category || 'Livestock'),
          breed: clean(d.breed),
          age: clean(d.age),
          sex: clean(d.sex),
          farmerName: clean(farmer?.fullName),
          farmerId: String(r.owner),
          village: clean(d.village || p.village || p.villageArea),
          district: clean(d.district || p.district),
          state: clean(d.state || p.state),
          healthStatus: clean(d.healthStatus || d.status || 'Healthy'),
          registeredDate: d.registeredDate || r.createdAt,
          _sourceRecordId: r._id.toString(),
          _sourceOwnerId: String(r.owner),
        };
      });
    }

    const mortality = mortalityReports.map((r) => ({ id: r._id.toString(), ...r.data, _recordId: r._id.toString(), _ownerId: String(r.owner), _sourceRecordId: r._id.toString() }));

    // Real farmer vaccination records in the veterinarian's jurisdiction.
    let regionalVaccinations = [];
    if (farmerIds.length) {
      const vaccinationRecords = await Vaccination.find({ owner: { $in: farmerIds } }).sort({ date: -1, createdAt: -1 }).lean();
      regionalVaccinations = vaccinationRecords.map((v) => {
        const farmer = farmers.find((f) => String(f._id) === String(v.owner));
        const p = profileOf(farmer);
        const nextDue = v.nextDueDate ? new Date(v.nextDueDate) : null;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        let status = 'Completed';
        if (nextDue) { nextDue.setHours(0, 0, 0, 0); if (nextDue < today) status = 'Overdue'; else if ((nextDue - today) <= 30 * 86400000) status = 'Due Soon'; }
        return {
          id: String(v._id),
          title: v.vaccineName,
          disease: v.vaccineName,
          scheduledDate: v.date ? new Date(v.date).toISOString().slice(0, 10) : '',
          nextDueDate: v.nextDueDate ? new Date(v.nextDueDate).toISOString().slice(0, 10) : '',
          status,
          targetAnimals: 1,
          vaccinatedCount: 1,
          species: v.species,
          animalId: v.animalId,
          farmerName: farmer?.fullName || '',
          village: p.village || p.villageArea || '',
          district: p.district || '',
          state: p.state || '',
          recordedBy: v.administeredBy || '',
          _sourceOwnerId: String(v.owner),
          _sourceRecordId: String(v._id),
          _sourceCollection: 'vaccinations',
        };
      });
    }

    const regionalAlerts = await RoleRecord.find({ collection: 'alerts' }).sort({ createdAt: -1 }).limit(500).lean();
    const alerts = regionalAlerts.filter((r) => matchesRegion(r.data || {}, region) || clean(r.data?.assignedVetId) === String(vet._id)).map(toItem);

    const diseaseMap = new Map();
    healthReports.forEach((r) => {
      const d = r.data || {};
      const symptoms = Array.isArray(d.symptoms) ? d.symptoms : [];
      const disease = clean(d.suspectedCondition || d.diagnosis || symptoms[0] || d.groupCategory || 'Unclassified livestock health signal');
      const key = disease.toLowerCase();
      const current = diseaseMap.get(key) || { id: `SURV-${key.replace(/\W+/g, '-').slice(0, 30)}`, disease, affectedCount: 0, riskLevel: 'Low', status: 'Monitoring', sector: clean(reportLocation(d).district || 'Regional'), updatedDate: r.updatedAt || r.createdAt };
      current.affectedCount += Array.isArray(d.selectedAnimalIds) && d.selectedAnimalIds.length ? d.selectedAnimalIds.length : 1;
      if (d.severity === 'severe') current.riskLevel = 'High'; else if (d.severity === 'moderate' && current.riskLevel !== 'High') current.riskLevel = 'Medium';
      diseaseMap.set(key, current);
    });

    byCollection.cases = [...cases, ...byCollection.cases.filter((c) => !c._sourceRecordId)];
    byCollection.animals = animals;
    byCollection.mortality = mortality;
    byCollection.vaccinations = [...regionalVaccinations, ...byCollection.vaccinations];
    byCollection.alerts = [...alerts, ...byCollection.alerts.filter((a) => !a._ownerId || a._ownerId === String(vet._id))];
    byCollection.surveillance = [...diseaseMap.values(), ...byCollection.surveillance];

    const assistance = await VeterinaryAssistanceRequest.find({ assignedProfessional: vet._id }).sort({ createdAt: -1 }).lean();
    const assistanceFarmerIds = [...new Set(assistance.map((r) => String(r.owner || '')).filter(Boolean))]
      .filter((id) => mongoose.isValidObjectId(id));
    const assistanceFarmers = assistanceFarmerIds.length
      ? await User.find({ _id: { $in: assistanceFarmerIds } }).select('_id fullName profile').lean()
      : [];
    const assistanceFarmerMap = new Map(assistanceFarmers.map((f) => [String(f._id), f]));

    byCollection.cases = [
      ...byCollection.cases,
      ...assistance.map((r) => {
        const farmer = assistanceFarmerMap.get(String(r.owner));
        const fp = farmer?.profile || {};
        return {
          ...serializeAssistance(r),
          caseId: `VA-${r._id.toString().slice(-8).toUpperCase()}`,
          reportedIssue: r.healthIssue,
          status: r.status,
          priority: r.emergency ? 'Critical' : 'Medium',
          source: 'Veterinary Assistance',
          farmerName: farmer?.fullName || '',
          farmerId: String(r.owner || ''),
          village: fp.village || fp.villageArea || '',
          district: fp.district || '',
          state: fp.state || '',
        };
      }),
    ];

    byCollection.profile_settings = [{
      id: `profile-${vet._id}`,
      fullName: vet.fullName,
      email: vet.email || '',
      mobile: vet.mobile || '',
      title: profileOf(vet).title || 'Veterinarian',
      regNumber: profileOf(vet).regNumber || '',
      degree: profileOf(vet).qualification || '',
      qualification: profileOf(vet).qualification || '',
      hospital: profileOf(vet).hospitalClinic || '',
      hospitalClinic: profileOf(vet).hospitalClinic || '',
      state: profileOf(vet).state || '',
      district: profileOf(vet).district || '',
      taluka: profileOf(vet).taluka || profileOf(vet).tehsil || profileOf(vet).block || '',
      villageArea: profileOf(vet).villageArea || profileOf(vet).village || '',
      specialization: profileOf(vet).specialization || '',
      department: profileOf(vet).departmentName || profileOf(vet).department || '',
      departmentName: profileOf(vet).departmentName || profileOf(vet).department || '',
      profilePhotoFileId: profileOf(vet).profilePhotoFileId || '',
      availability: profileOf(vet).availability || 'Available',
      notificationsEmail: profileOf(vet).notificationsEmail ?? true,
      notificationsSMS: profileOf(vet).notificationsSMS ?? true,
    }];

    return res.json({ success: true, message: 'Veterinarian data hydrated from MongoDB.', data: { data: byCollection } });
  } catch (error) { next(error); }
};


const listParaveterinaryOptions = async (req, res, next) => {
  try {
    const caseId = clean(req.params.caseId);
    const report = await RoleRecord.findOne({ collection: 'health_reports', 'data.caseId': caseId }).lean();
    if (!report) return res.status(404).json({ success: false, message: 'Health case not found.' });
    if (!isHealthReportAssignedToVet(report, req.user._id)) return res.status(403).json({ success: false, message: 'You are not assigned to this health case.' });
    const farmer = await getAccessibleFarmer(req.user, report.owner);
    if (!farmer) return res.status(403).json({ success: false, message: 'You are not authorized to access this case.' });
    const d = report.data || {};
    const caseLoc = locationOf(d);

    const filter = { role: { $in: ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'] }, status: 'active' };
    if (caseLoc.state) filter['profile.state'] = new RegExp(`^${escapeRegex(caseLoc.state)}$`, 'i');
    if (caseLoc.district) filter['profile.district'] = new RegExp(`^${escapeRegex(caseLoc.district)}$`, 'i');
    const workers = await User.find(filter).select('_id fullName mobile profile').limit(200).lean();

    // Filter strictly to the SAME TALUKA (NEVER cross taluka)
    const sameTalukaWorkers = workers.filter((worker) => {
      const wLoc = locationOf(worker);
      if (caseLoc.taluka) {
        if (!wLoc.taluka || lower(wLoc.taluka) !== lower(caseLoc.taluka)) return false;
      }
      return true;
    });

    const formatWorker = (worker, isSameVillage, tier) => {
      const wLoc = locationOf(worker);
      const distanceKm = haversineKm(wLoc.coordinates, caseLoc.coordinates);
      return {
        id: String(worker._id),
        paraveterinaryId: String(worker._id),
        fullName: worker.fullName,
        mobile: worker.mobile || '',
        qualification: worker.profile?.qualification || '',
        assignedArea: wLoc.village || worker.profile?.assignedArea || '',
        village: wLoc.village,
        taluka: wLoc.taluka,
        district: wLoc.district,
        state: wLoc.state,
        isSameVillage,
        tier,
        matchType: isSameVillage ? 'Same Village' : 'Nearby Village (Same Taluka)',
        distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
      };
    };

    const sameVillageList = sameTalukaWorkers
      .filter((w) => {
        const wLoc = locationOf(w);
        return caseLoc.village && wLoc.village && lower(wLoc.village) === lower(caseLoc.village);
      })
      .map((w) => formatWorker(w, true, 'SAME_VILLAGE'))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || a.fullName.localeCompare(b.fullName));

    const nearbyVillageList = sameTalukaWorkers
      .filter((w) => {
        const wLoc = locationOf(w);
        return !(caseLoc.village && wLoc.village && lower(wLoc.village) === lower(caseLoc.village));
      })
      .map((w) => formatWorker(w, false, 'NEARBY_VILLAGE'))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || (a.village || '').localeCompare(b.village || '') || a.fullName.localeCompare(b.fullName));

    // Hierarchy rule:
    // 1. First show para-vets from SAME VILLAGE + SAME TALUKA.
    // 2. If none exist, show para-vets from nearby villages ONLY within the SAME TALUKA.
    // 3. If none in taluka, return empty list.
    const items = sameVillageList.length > 0 ? sameVillageList : nearbyVillageList;

    return res.json({
      success: true,
      data: {
        items,
        hierarchyLevel: sameVillageList.length > 0 ? 'SAME_VILLAGE' : (nearbyVillageList.length > 0 ? 'NEARBY_VILLAGE' : 'NONE'),
        sameVillageCount: sameVillageList.length,
        nearbyVillageCount: nearbyVillageList.length,
        caseLocation: caseLoc,
      },
    });
  } catch (error) { next(error); }
};

const listLaboratoryOptions = async (req, res, next) => {
  try {
    const caseId = clean(req.params.caseId);
    const report = await RoleRecord.findOne({ collection: 'health_reports', 'data.caseId': caseId }).lean();
    if (!report) return res.status(404).json({ success: false, message: 'Health case not found.' });
    if (!isHealthReportAssignedToVet(report, req.user._id)) return res.status(403).json({ success: false, message: 'You are not assigned to this health case.' });
    const farmer = await getAccessibleFarmer(req.user, report.owner);
    if (!farmer) return res.status(403).json({ success: false, message: 'You are not authorized to access this case.' });
    const d = report.data || {};
    const caseLoc = locationOf(d);

    const filter = { role: { $in: ['Laboratory Officer', 'laboratory_officer', 'laboratory'] }, status: 'active' };
    if (caseLoc.state) filter['profile.state'] = new RegExp(`^${escapeRegex(caseLoc.state)}$`, 'i');
    if (caseLoc.district) filter['profile.district'] = new RegExp(`^${escapeRegex(caseLoc.district)}$`, 'i');
    const labs = await User.find(filter).select('_id fullName mobile role profile').limit(200).lean();

    // Filter strictly to the SAME TALUKA (NEVER cross taluka)
    const sameTalukaLabs = labs.filter((lab) => {
      const lLoc = locationOf(lab);
      if (caseLoc.taluka) {
        if (!lLoc.taluka || lower(lLoc.taluka) !== lower(caseLoc.taluka)) return false;
      }
      return true;
    });

    const formatLab = (lab, isSameVillage, tier) => {
      const lLoc = locationOf(lab);
      const distanceKm = haversineKm(lLoc.coordinates, caseLoc.coordinates);
      const labName = lab.profile?.laboratoryName || lab.profile?.labName || lab.fullName;
      return {
        id: String(lab._id),
        laboratoryId: String(lab._id),
        labId: String(lab._id),
        labName,
        laboratoryName: labName,
        fullName: lab.fullName,
        mobile: lab.mobile || '',
        village: lLoc.village,
        taluka: lLoc.taluka,
        district: lLoc.district,
        state: lLoc.state,
        isSameVillage,
        tier,
        matchType: isSameVillage ? 'Same Village' : 'Nearby Village (Same Taluka)',
        distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
      };
    };

    const sameVillageList = sameTalukaLabs
      .filter((lab) => {
        const lLoc = locationOf(lab);
        return caseLoc.village && lLoc.village && lower(lLoc.village) === lower(caseLoc.village);
      })
      .map((l) => formatLab(l, true, 'SAME_VILLAGE'))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || a.labName.localeCompare(b.labName));

    const nearbyVillageList = sameTalukaLabs
      .filter((lab) => {
        const lLoc = locationOf(lab);
        return !(caseLoc.village && lLoc.village && lower(lLoc.village) === lower(caseLoc.village));
      })
      .map((l) => formatLab(l, false, 'NEARBY_VILLAGE'))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || (a.village || '').localeCompare(b.village || '') || a.labName.localeCompare(b.labName));

    // Hierarchy rule:
    // SAME VILLAGE + SAME TALUKA -> nearby village + SAME TALUKA -> no eligible lab
    const items = sameVillageList.length > 0 ? sameVillageList : nearbyVillageList;

    return res.json({
      success: true,
      data: {
        items,
        hierarchyLevel: sameVillageList.length > 0 ? 'SAME_VILLAGE' : (nearbyVillageList.length > 0 ? 'NEARBY_VILLAGE' : 'NONE'),
        sameVillageCount: sameVillageList.length,
        nearbyVillageCount: nearbyVillageList.length,
        caseLocation: caseLoc,
      },
    });
  } catch (error) { next(error); }
};

const assignCaseToParaveterinary = async (req, res, next) => {
  try {
    const caseId = clean(req.params.caseId);
    const paraveterinaryId = clean(req.body?.paraveterinaryId || req.body?.paravetId);
    if (!caseId || !mongoose.isValidObjectId(paraveterinaryId)) {
      return res.status(400).json({ success: false, message: 'Valid case ID and para-veterinary ID are required.' });
    }
    const para = await User.findOne({ _id: paraveterinaryId, role: { $in: ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'] }, status: 'active' }).select('_id fullName profile').lean();
    if (!para) return res.status(404).json({ success: false, message: 'Para-veterinary worker not found.' });

    const report = await RoleRecord.findOne({ collection: 'health_reports', 'data.caseId': caseId }).sort({ updatedAt: -1 });
    if (!report) return res.status(404).json({ success: false, message: 'Health case not found.' });
    if (!isHealthReportAssignedToVet(report, req.user._id)) return res.status(403).json({ success: false, message: 'You are not assigned to this health case.' });

    const accessible = await getAccessibleFarmer(req.user, report.owner);
    if (!accessible) return res.status(403).json({ success: false, message: 'You are not authorized to assign this farmer case.' });

    const d = report.data || {};
    const caseLocation = locationOf(d);
    const paraLocation = locationOf(para);

    // Strict Taluka Enforcement: NEVER allow assignment from another taluka
    if (caseLocation.taluka && paraLocation.taluka && lower(caseLocation.taluka) !== lower(paraLocation.taluka)) {
      return res.status(403).json({
        success: false,
        message: `Para-veterinary worker is located in taluka '${paraLocation.taluka}', which is outside the case taluka '${caseLocation.taluka}'. Cross-taluka assignment is prohibited.`,
      });
    }
    if (caseLocation.district && paraLocation.district && lower(caseLocation.district) !== lower(paraLocation.district)) {
      return res.status(403).json({ success: false, message: 'Para-veterinary worker is outside the case district.' });
    }
    d.assignedVetId = String(req.user._id);
    d.assignedVetName = req.user.fullName;
    d.assignedParaveterinaryId = String(para._id);
    d.assignedParaveterinaryName = para.fullName;
    d.furtherInvestigationRequired = true;
    d.status = d.status === 'Resolved' ? d.status : 'Further Investigation Required';
    d.paraveterinaryAssignedAt = new Date().toISOString();
    appendTimelineEvent(d, {
      stage: 'Paraveterinary Assigned',
      eventKey: `case:${caseId}:para-assigned`,
      date: d.paraveterinaryAssignedAt,
      details: `Field investigation assigned to ${para.fullName}.`,
      caseId,
      actorId: String(req.user._id),
      actorRole: req.user.role,
    });
    report.data = d;
    await report.save();

    const farmer = await User.findById(report.owner);
    if (farmer) {
      const ids = Array.isArray(farmer.profile?.assignedParaveterinaryIds) ? farmer.profile.assignedParaveterinaryIds.map(String) : [];
      if (!ids.includes(String(para._id))) ids.push(String(para._id));
      farmer.profile = { ...(farmer.profile || {}), assignedParaveterinaryIds: [...new Set(ids)] };
      await farmer.save();
    }

    await RoleRecord.findOneAndUpdate(
      { owner: report.owner, collection: 'health_records', 'data.caseId': caseId },
      {
        $set: {
          'data.status': d.status,
          'data.reviewStatus': 'Further Investigation Required',
          'data.veterinarianName': req.user.fullName,
          'data.veterinarianId': String(req.user._id),
          'data.paraveterinaryId': String(para._id),
          'data.paraveterinaryName': para.fullName,
          'data.furtherInvestigationRequired': true,
          'data.paraveterinaryAssignedAt': d.paraveterinaryAssignedAt,
          'data.updatedAt': new Date().toISOString(),
        },
        $setOnInsert: {
          owner: report.owner,
          role: 'Farmer',
          collection: 'health_records',
          data: { caseId, farmerId: String(report.owner), farmerName: accessible.fullName, animalId: d.animalId || '', species: d.species || '', recordType: 'Veterinary Field Investigation', issue: d.otherSymptomText || 'Further investigation required' },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Promise.all([
      writeAudit(req.user, 'CASE_ASSIGNED_TO_PARAVETERINARY', { caseId, farmerId: String(report.owner), paraveterinaryId: String(para._id) }, 'Veterinarian'),
      writeNotification(para, {
        notificationKey: `investigation-assigned:${caseId}`,
        title: 'Field investigation assigned',
        message: `Case ${caseId} requires field investigation${d.sampleRequired ? ' and sample collection' : ''}.`,
        type: 'Investigation Assigned',
        priority: d.severity === 'severe' ? 'High' : 'Medium',
        caseId,
      }),
      writeNotification(report.owner, {
        notificationKey: `investigation-requested:${caseId}`,
        title: 'Further investigation requested',
        message: `Veterinarian ${req.user.fullName} assigned ${para.fullName} for field investigation on case ${caseId}.`,
        type: 'Investigation Requested',
        priority: 'Medium',
        caseId,
      }),
    ]);

    return res.json({ success: true, message: 'Case assigned to para-veterinary worker.', data: { caseId, farmerId: String(report.owner), paraveterinaryId: String(para._id), paraveterinaryName: para.fullName } });
  } catch (error) { next(error); }
};

const syncCases = async (req, res, next) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 500) : [];
    const saved = [];
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const caseId = clean(item.caseId || item.id);
      if (!caseId) continue;

      // Canonical clinical cases must originate from an existing Farmer report.
      // Do not create a second veterinarian-only case when the source link is missing.
      if (!mongoose.isValidObjectId(item._sourceRecordId) || !mongoose.isValidObjectId(item._sourceOwnerId)) {
        continue;
      }

      const report = await RoleRecord.findOne({
        _id: item._sourceRecordId,
        owner: item._sourceOwnerId,
        collection: 'health_reports',
        'data.caseId': caseId,
      });
      if (!report) continue;
      if (!isHealthReportAssignedToVet(report, req.user._id)) {
        return res.status(403).json({ success: false, message: `You are not assigned to case ${caseId}.` });
      }

      const farmer = await getAccessibleFarmer(req.user, report.owner);
      if (!farmer) {
        return res.status(403).json({ success: false, message: `You are not authorized to update case ${caseId}.` });
      }

      const d = report.data || {};
      const previousStatus = clean(d.status);
      const now = new Date().toISOString();
      const next = {
        ...d,
        caseId,
        farmerId: String(report.owner),
        farmerName: d.farmerName || farmer.fullName || '',
        status: item.status || d.status,
        assignedVetId: String(req.user._id),
        assignedVetName: req.user.fullName,
        assignedAt: d.assignedAt || now,
        clinicalAssessment: item.clinicalAssessment ?? d.clinicalAssessment ?? '',
        suspectedCondition: item.suspectedCondition ?? d.suspectedCondition ?? '',
        diagnosis: item.suspectedCondition ?? item.diagnosis ?? d.diagnosis ?? '',
        prescriptionDetails: item.prescriptionDetails ?? d.prescriptionDetails ?? '',
        treatment: item.prescriptionDetails ?? item.treatment ?? d.treatment ?? '',
        sampleRequired: item.sampleRequired ?? d.sampleRequired ?? false,
        sampleType: item.sampleType ?? d.sampleType ?? '',
        veterinarianUpdatedAt: now,
        reviewStatus: 'Reviewed by Veterinarian',
        veterinarianId: String(req.user._id),
        veterinarianName: req.user.fullName,
        assignedParaveterinaryId: clean(item.assignedParaveterinaryId || item.assignedParavetId || d.assignedParaveterinaryId || d.assignedParavetId),
        assignedParaveterinaryName: clean(item.assignedParaveterinaryName || d.assignedParaveterinaryName),
        furtherInvestigationRequired: item.furtherInvestigationRequired ?? d.furtherInvestigationRequired ?? false,
        finalVeterinaryDecision: item.finalVeterinaryDecision ?? d.finalVeterinaryDecision ?? '',
        outbreakSuspected: item.outbreakSuspected ?? d.outbreakSuspected ?? false,
        notifiableDisease: item.notifiableDisease ?? d.notifiableDisease ?? false,
        escalationReason: clean(item.escalationReason ?? d.escalationReason),
        riskLevel: clean(item.riskLevel ?? item.priority ?? d.riskLevel ?? d.priority),
        governmentEscalationRequired: Boolean(
          (item.governmentEscalationRequired ?? d.governmentEscalationRequired ?? false) ||
          lower(item.status || d.status) === 'escalated' || Boolean(item.outbreakSuspected) || Boolean(item.notifiableDisease)
        ),
      };
      if (lower(next.status) === 'escalated') next.governmentEscalationRequired = true;

      appendTimelineEvent(next, {
        stage: previousStatus ? 'Veterinary Review' : 'Veterinary Review',
        eventKey: `case:${caseId}:veterinary-review`,
        date: next.assignedAt,
        details: next.clinicalAssessment || 'Case reviewed by veterinarian.',
        caseId,
        actorId: String(req.user._id),
        actorRole: req.user.role,
      });
      if (next.diagnosis || next.prescriptionDetails) {
        appendTimelineEvent(next, {
          stage: next.prescriptionDetails ? 'Treatment' : 'Assessment',
          eventKey: `case:${caseId}:clinical-plan`,
          date: now,
          details: [next.diagnosis, next.prescriptionDetails].filter(Boolean).join(' | ') || 'Clinical assessment recorded.',
          caseId,
          actorId: String(req.user._id),
          actorRole: req.user.role,
        });
      }
      if (lower(next.status) === 'resolved' || lower(next.status) === 'closed') {
        next.finalVeterinaryDecision = next.finalVeterinaryDecision || next.prescriptionDetails || next.diagnosis || 'Case resolved after veterinary review.';
        appendTimelineEvent(next, {
          stage: 'Resolved',
          eventKey: `case:${caseId}:resolved`,
          date: now,
          details: next.finalVeterinaryDecision,
          caseId,
          actorId: String(req.user._id),
          actorRole: req.user.role,
        });
      }

      if (next.governmentEscalationRequired || next.outbreakSuspected || next.notifiableDisease) {
        next.governmentEscalated = true;
        next.governmentEscalatedAt = d.governmentEscalatedAt || now;
        appendTimelineEvent(next, {
          stage: 'Government Escalation',
          eventKey: `case:${caseId}:government-escalation`,
          date: next.governmentEscalatedAt,
          details: next.escalationReason || 'Veterinarian escalated the case for government surveillance review.',
          caseId,
          actorId: String(req.user._id),
          actorRole: req.user.role,
        });
      }

      if (next.assignedParaveterinaryId && mongoose.isValidObjectId(next.assignedParaveterinaryId)) {
        const para = await User.findOne({ _id: next.assignedParaveterinaryId, role: { $in: ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'] }, status: 'active' }).select('_id fullName profile').lean();
        if (para) {
          const caseLoc = locationOf(d);
          const paraLoc = locationOf(para);
          if (caseLoc.taluka && paraLoc.taluka && lower(caseLoc.taluka) !== lower(paraLoc.taluka)) {
            return res.status(403).json({
              success: false,
              message: `Para-veterinary worker ${para.fullName} is from taluka '${paraLoc.taluka}', which is outside the case taluka '${caseLoc.taluka}'. Cross-taluka assignment is prohibited.`,
            });
          }
          next.assignedParaveterinaryName = para.fullName;
          const farmerDoc = await User.findById(report.owner);
          if (farmerDoc) {
            const ids = Array.isArray(farmerDoc.profile?.assignedParaveterinaryIds) ? farmerDoc.profile.assignedParaveterinaryIds.map(String) : [];
            if (!ids.includes(String(para._id))) ids.push(String(para._id));
            farmerDoc.profile = { ...(farmerDoc.profile || {}), assignedParaveterinaryIds: [...new Set(ids)] };
            await farmerDoc.save();
          }
        }
      }

      report.data = next;
      await report.save();
      await RoleRecord.findOneAndUpdate(
        { owner: report.owner, collection: 'health_records', 'data.caseId': caseId },
        {
          $set: {
            'data.status': next.status,
            'data.reviewStatus': 'Reviewed by Veterinarian',
            'data.diagnosis': next.diagnosis,
            'data.doctor': req.user.fullName,
            'data.veterinarianName': req.user.fullName,
            'data.veterinarianId': String(req.user._id),
            'data.prescriptionDetails': next.prescriptionDetails,
            'data.clinicalAssessment': next.clinicalAssessment,
            'data.sampleRequired': next.sampleRequired,
            'data.sampleType': next.sampleType,
            'data.finalVeterinaryDecision': next.finalVeterinaryDecision,
            'data.veterinarianUpdatedAt': next.veterinarianUpdatedAt,
            'data.updatedAt': now,
          },
          $setOnInsert: {
            owner: report.owner,
            role: 'Farmer',
            collection: 'health_records',
            data: {
              caseId,
              farmerId: String(report.owner),
              farmerName: farmer.fullName || '',
              animalId: item.animalId || '',
              species: item.species || '',
              issue: item.reportedIssue || 'Veterinary clinical case',
              recordType: 'Veterinary Review',
              createdAt: now,
            },
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      await Promise.all([
        writeAudit(req.user, 'VETERINARY_CASE_REVIEWED', { caseId, farmerId: String(report.owner), status: next.status, sampleRequired: Boolean(next.sampleRequired) }, 'Veterinarian'),
        writeNotification(report.owner, {
          notificationKey: `vet-case-update:${caseId}:${next.status || 'reviewed'}`,
          title: lower(next.status) === 'resolved' ? 'Health case resolved' : 'Veterinary case updated',
          message: lower(next.status) === 'resolved'
            ? `Veterinarian ${req.user.fullName} completed the final review for case ${caseId}.`
            : `Veterinarian ${req.user.fullName} updated case ${caseId}.`,
          type: lower(next.status) === 'resolved' ? 'Final Veterinary Decision' : 'Treatment Update',
          priority: 'Info',
          caseId,
        }),
      ]);

      if (next.governmentEscalated && !d.governmentEscalated) {
        const governmentRecipients = await notifyGovernmentEscalation(req.user, report, next);
        await writeAudit(req.user, 'GOVERNMENT_CASE_ESCALATED', {
          caseId,
          farmerId: String(report.owner),
          reason: next.escalationReason,
          outbreakSuspected: Boolean(next.outbreakSuspected),
          notifiableDisease: Boolean(next.notifiableDisease),
          recipients: governmentRecipients,
        }, 'Veterinarian');
      }

      saved.push(await mapHealthReportToCase(report.toObject ? report.toObject() : report));
    }
    return res.json({ success: true, message: 'Veterinary cases synchronized with canonical Farmer health reports.', data: { items: saved } });
  } catch (error) { next(error); }
};

const updateProfile = async (req, res, next) => {
  try {
    const body = req.body || {};
    const p = req.user.profile || {};
    req.user.profile = {
      ...p,
      state: clean(body.state ?? p.state),
      district: clean(body.district ?? p.district),
      taluka: clean(body.taluka ?? body.tehsil ?? body.block ?? p.taluka),
      villageArea: clean(body.villageArea ?? body.village ?? p.villageArea),
      regNumber: clean(body.regNumber ?? p.regNumber),
      qualification: clean(body.qualification ?? body.degree ?? p.qualification),
      hospitalClinic: clean(body.hospitalClinic ?? body.hospital ?? p.hospitalClinic),
      specialization: clean(body.specialization ?? p.specialization),
      availability: clean(body.availability ?? (p.availability || 'Available')),
      title: clean(body.title ?? (p.title || 'Veterinarian')),
    };
    if (body.fullName) req.user.fullName = clean(body.fullName);
    await req.user.save();
    const { publicUser } = require('../services/tokenService');
    return res.json({ success: true, message: 'Veterinarian profile updated.', data: { user: publicUser(req.user) } });
  } catch (error) { next(error); }
};

const listAssistance = async (req, res, next) => {
  try {
    const filter = { assignedProfessional: req.user._id };
    if (req.query.status) filter.status = clean(req.query.status);
    const records = await VeterinaryAssistanceRequest.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: { items: records.map(serializeAssistance) } });
  } catch (error) { next(error); }
};

const updateAssistance = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid assistance request ID.' });
    const record = await VeterinaryAssistanceRequest.findOne({ _id: req.params.id, assignedProfessional: req.user._id });
    if (!record) return res.status(404).json({ success: false, message: 'Assistance request not found for this veterinarian.' });
    const allowed = ['Accepted', 'In Progress', 'Completed', 'Rejected'];
    if (req.body.status && allowed.includes(req.body.status)) record.status = req.body.status;
    await record.save();
    return res.json({ success: true, message: 'Assistance request updated.', data: { item: serializeAssistance(record) } });
  } catch (error) { next(error); }
};

module.exports = { hydrate, syncCases, updateProfile, listAssistance, updateAssistance, assignFarmer, unassignFarmer, mirrorClinicalRecordsToFarmer, listParaveterinaryOptions, assignCaseToParaveterinary, listLaboratoryOptions, isHealthReportAssignedToVet };
