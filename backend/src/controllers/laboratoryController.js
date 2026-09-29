const mongoose = require('mongoose');
const RoleRecord = require('../models/RoleRecord');
const User = require('../models/User');
const { nextLabReportId, appendTimelineEvent, writeAudit, writeNotification } = require('../services/integrationService');

const COLLECTIONS = new Set(['samples', 'tests', 'results', 'alerts', 'profile']);
const FARMER_ROLES = ['Farmer', 'farmer'];
const PARA_ROLES = ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'];
const VET_ROLES = ['Veterinarian', 'veterinarian'];

const clean = (value) => (value == null ? '' : String(value).trim());
const lower = (value) => clean(value).toLowerCase();

const toItem = (record) => ({
  id: clean(record.data?.id || record.data?.sampleId || record.data?.resultId || record._id),
  ...(record.data || {}),
  _recordId: String(record._id),
  _ownerId: record.owner ? String(record.owner) : '',
  _createdAt: record.createdAt,
  _updatedAt: record.updatedAt,
});

const profileText = (user) => {
  const p = user?.profile || {};
  return [
    user?.fullName,
    p.labName,
    p.laboratoryName,
    p.organization,
    p.hospitalClinic,
    p.department,
    p.district,
    p.state,
  ].filter(Boolean).join(' ').toLowerCase();
};

const targetedToLab = (lab, data = {}) => {
  const labId = clean(data.laboratoryId || data.labId);
  if (labId) return labId === String(lab._id);
  const destination = lower(data.destinationLab || data.laboratory || data.labName || data.lab || data.destination);
  if (!destination) return false;
  return profileText(lab).includes(destination);
};

const sampleKey = (data = {}) => clean(data.sampleId || data.id || `${data.caseId || ''}:${data.animalId || ''}:${data.sampleType || ''}`);

const normalizeInboundSample = (record, sourceRole, sourceUser) => {
  const d = record.data || {};
  const id = sampleKey(d) || `SMP-${record._id}`;
  const rawStatus = lower(d.status);
  const status = ['received', 'under testing', 'testing', 'completed', 'reported', 'rejected'].includes(rawStatus)
    ? (rawStatus === 'testing' ? 'Under Testing' : d.status)
    : 'Received';

  return {
    ...d,
    id,
    sampleId: id,
    caseId: clean(d.caseId || d.healthCaseId || d.case),
    farmerId: clean(d.farmerId || d.ownerId || d._sourceOwnerId),
    farmId: clean(d.farmId),
    farmerName: clean(d.farmerName),
    village: clean(d.village || d.location?.village),
    district: clean(d.district || d.location?.district),
    state: clean(d.state || d.location?.state),
    animalId: clean(d.animalId || d.animalTag || d.tagNumber),
    animalName: clean(d.animalName || d.name),
    animalType: clean(d.animalType || d.species || d.category),
    species: clean(d.species || d.animalType || d.category),
    sampleType: clean(d.sampleType || d.specimen || d.sample),
    testCategory: clean(d.testCategory || d.category),
    testRequired: clean(d.testRequired || d.testRequested || d.requestedTest || d.test),
    suspectedCondition: clean(d.suspectedCondition || d.suspectedCause || d.diagnosis),
    priority: clean(d.priority || (lower(d.severity) === 'severe' ? 'High' : 'Medium')) || 'Medium',
    collectionDate: d.collectionDate || d.date || record.createdAt,
    collectionTime: clean(d.collectionTime || d.time),
    location: d.location || { state: clean(d.state), district: clean(d.district), taluka: clean(d.taluka || d.block), village: clean(d.village) },
    fieldNotes: clean(d.fieldNotes || d.notes || d.description),
    status,
    referredBy: clean(d.referredBy || sourceUser?.fullName || sourceRole),
    veterinarianId: clean(d.veterinarianId || d.assignedVeterinarianId),
    veterinarianName: clean(d.veterinarianName || d.assignedVeterinarianName),
    paraveterinaryId: clean(d.paraveterinaryId || d.assignedParaveterinaryId),
    paraveterinaryName: clean(d.paraveterinaryName || d.assignedParaveterinaryName),
    laboratoryId: clean(d.laboratoryId),
    laboratoryName: clean(d.laboratoryName),
    source: sourceRole,
    sourceUserId: sourceUser?._id ? String(sourceUser._id) : clean(record.owner),
    sourceRecordId: String(record._id),
    sourceCollection: record.collection,
    notes: clean(d.notes || d.description),
    createdAt: d.createdAt || record.createdAt,
    updatedAt: d.updatedAt || record.updatedAt,
  };
};

const importInboundSamples = async (lab) => {
  const sourceRecords = await RoleRecord.find({
    collection: { $in: ['samples', 'lab_samples'] },
    owner: { $ne: lab._id },
  }).sort({ createdAt: -1 }).lean();

  if (!sourceRecords.length) return 0;

  const ownerIds = [...new Set(sourceRecords.map((r) => String(r.owner || '')).filter(mongoose.isValidObjectId))];
  const owners = ownerIds.length
    ? await User.find({ _id: { $in: ownerIds }, role: { $in: [...PARA_ROLES, ...VET_ROLES] } }).select('_id fullName role profile').lean()
    : [];
  const ownerMap = new Map(owners.map((u) => [String(u._id), u]));

  let imported = 0;
  for (const record of sourceRecords) {
    const owner = ownerMap.get(String(record.owner));
    if (!owner || !targetedToLab(lab, record.data || {})) continue;

    const sourceRole = PARA_ROLES.includes(owner.role) ? 'Para-veterinary Worker' : 'Veterinarian';
    const sample = normalizeInboundSample(record, sourceRole, owner);
    if (!sample.sampleId && !sample.caseId) continue;

    const existing = await RoleRecord.findOne({
      owner: lab._id,
      collection: 'samples',
      $or: [
        { 'data.sampleId': sample.sampleId },
        { 'data.id': sample.sampleId },
        ...(sample.caseId ? [{ 'data.caseId': sample.caseId, 'data.sourceRecordId': sample.sourceRecordId }] : []),
      ],
    }).lean();

    if (!existing) {
      await RoleRecord.create({ owner: lab._id, role: lab.role, collection: 'samples', data: sample });
      imported += 1;
    }
  }
  return imported;
};

const mirrorResultsDownstream = async (lab, results) => {
  let mirrored = 0;
  const rejected = [];
  for (const item of results) {
    if (!item || typeof item !== 'object') continue;

    const sampleId = clean(item.sampleId || item.sample || item.id);
    const linkedSampleRecord = sampleId
      ? await RoleRecord.findOne({
          owner: lab._id,
          collection: 'samples',
          $or: [{ 'data.sampleId': sampleId }, { 'data.id': sampleId }],
        }).sort({ updatedAt: -1 }).lean()
      : null;
    if (!linkedSampleRecord) {
      rejected.push({ sampleId, reason: 'Laboratory result is not linked to a sample owned by this laboratory.' });
      continue;
    }
    const linkedSample = linkedSampleRecord.data || {};
    const enriched = { ...linkedSample, ...item, sampleId: sampleId || linkedSample.sampleId };
    const farmerId = clean(enriched.farmerId || enriched.ownerId || enriched._sourceOwnerId);
    const caseId = clean(enriched.caseId);
    if (!farmerId || !mongoose.isValidObjectId(farmerId) || !caseId) {
      rejected.push({ sampleId, reason: 'Sample is missing canonical farmer/case relationship.' });
      continue;
    }

    const farmer = await User.findOne({ _id: farmerId, role: { $in: FARMER_ROLES }, status: 'active' }).select('_id role fullName').lean();
    if (!farmer) {
      rejected.push({ sampleId, reason: 'Linked Farmer is unavailable.' });
      continue;
    }
    const healthReport = await RoleRecord.findOne({ owner: farmer._id, collection: 'health_reports', 'data.caseId': caseId });
    if (!healthReport) {
      rejected.push({ sampleId, reason: 'Canonical Farmer health case was not found.' });
      continue;
    }

    const verification = lower(enriched.verificationStatus || enriched.verification || enriched.status);
    const publishable = ['verified', 'published', 'reported', 'completed', 'result available', 'result_available'].some((value) => verification === value)
      || Boolean(enriched.publish === true || enriched.isVerified === true);
    if (!publishable) continue; // Draft/testing results remain laboratory-only.

    const labReportId = clean(enriched.labReportId) || await nextLabReportId(caseId);
    const resultId = clean(enriched.resultId || enriched.id || labReportId);
    const resultValue = clean(enriched.result || enriched.interpretation || enriched.verifiedResult || enriched.findings);
    const now = new Date().toISOString();
    const data = {
      id: `LAB-${resultId}`,
      labReportId,
      resultId,
      caseId,
      sampleId: clean(enriched.sampleId),
      farmerId: String(farmer._id),
      farmId: clean(enriched.farmId || healthReport.data?.farmId),
      farmerName: farmer.fullName || clean(enriched.farmerName),
      animalId: clean(enriched.animalId || healthReport.data?.animalId),
      animalName: clean(enriched.animalName || healthReport.data?.animalName),
      species: clean(enriched.species || enriched.animalType || healthReport.data?.species),
      veterinarianId: clean(enriched.veterinarianId || healthReport.data?.assignedVeterinarianId || healthReport.data?.veterinarianId),
      paraveterinaryId: clean(enriched.paraveterinaryId || healthReport.data?.assignedParaveterinaryId),
      recordType: 'Laboratory Result',
      issue: clean(enriched.testRequired || enriched.testName || enriched.testCategory || 'Diagnostic Test'),
      diagnosis: resultValue,
      details: clean(enriched.remarks || enriched.notes || enriched.comments || enriched.observation),
      status: 'Result Available',
      verificationStatus: clean(enriched.verificationStatus || (enriched.isVerified ? 'Verified' : 'Published')) || 'Verified',
      reviewStatus: 'Verified by Laboratory',
      recordedBy: 'Laboratory Officer',
      laboratoryOfficerId: String(lab._id),
      laboratoryOfficerName: lab.fullName,
      laboratoryId: String(lab._id),
      laboratoryName: lab.profile?.laboratoryName || lab.profile?.labName || lab.fullName,
      result: resultValue,
      remarks: clean(enriched.remarks || enriched.notes || enriched.comments),
      testType: clean(enriched.testType || enriched.testRequired || enriched.testName),
      testingDate: enriched.testingDate || enriched.completedAt || enriched.date || now,
      date: enriched.reportedAt || enriched.completedAt || enriched.date || now,
      sourceCollection: 'results',
      sourceRecordId: resultId,
      createdAt: enriched.createdAt || now,
      updatedAt: now,
    };

    await RoleRecord.findOneAndUpdate(
      {
        owner: farmer._id,
        collection: 'health_records',
        'data.laboratoryId': String(lab._id),
        'data.sourceCollection': 'results',
        'data.labReportId': labReportId,
      },
      { $set: { owner: farmer._id, role: farmer.role, collection: 'health_records', data } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const d = healthReport.data || {};
    d.labStatus = 'Result Available';
    d.labResult = data.result;
    d.labReportId = labReportId;
    d.labSampleId = data.sampleId;
    d.sampleId = data.sampleId;
    d.laboratoryId = String(lab._id);
    d.laboratoryName = data.laboratoryName;
    d.labReportedAt = data.date;
    d.status = lower(d.status) === 'resolved' ? d.status : 'Laboratory Result Available';
    appendTimelineEvent(d, {
      stage: 'Lab Result Available',
      eventKey: `lab-result:${labReportId}`,
      caseId,
      sampleId: data.sampleId,
      actorId: lab._id,
      actorRole: lab.role,
      details: data.result || 'Verified laboratory result is available.',
    });
    healthReport.data = d;
    await healthReport.save();

    const veterinarianId = data.veterinarianId;
    await Promise.all([
      writeNotification(farmer._id, {
        type: 'Laboratory Result',
        title: 'Laboratory result available',
        message: `Verified laboratory report ${labReportId} is available for case ${caseId}.`,
        caseId,
        sampleId: data.sampleId,
        notificationKey: `farmer-lab-result:${labReportId}`,
      }),
      veterinarianId && mongoose.isValidObjectId(veterinarianId)
        ? writeNotification(veterinarianId, {
            type: 'Laboratory Result',
            title: 'Laboratory result requires review',
            message: `Report ${labReportId} is available for case ${caseId}.`,
            caseId,
            sampleId: data.sampleId,
            notificationKey: `vet-lab-result:${labReportId}`,
          })
        : Promise.resolve(null),
      writeAudit(lab, 'LAB_RESULT_PUBLISHED', { caseId, sampleId: data.sampleId, labReportId, farmerId: String(farmer._id), veterinarianId }, 'Laboratory'),
    ]);
    mirrored += 1;
  }
  return { mirrored, rejected };
};

const hydrate = async (req, res, next) => {
  try {
    // Canonical samples/results are read through /api/v2/samples and
    // /api/v2/lab-results. Legacy RoleRecord data remains read-only here for
    // profile/alert compatibility; do not import or manufacture a second lab
    // sample store during hydration.
    const imported = 0;
    const records = await RoleRecord.find({ owner: req.user._id, collection: { $in: [...COLLECTIONS] } }).sort({ createdAt: -1 }).lean();
    const data = Object.fromEntries([...COLLECTIONS].map((c) => [c, []]));
    records.forEach((record) => data[record.collection]?.push(toItem(record)));

    return res.json({
      success: true,
      message: 'Laboratory workspace hydrated from MongoDB.',
      data: { data, meta: { importedInboundSamples: imported } },
    });
  } catch (error) { next(error); }
};

const listRecords = async (req, res, next) => {
  try {
    const { collection } = req.params;
    if (!COLLECTIONS.has(collection)) return res.status(400).json({ success: false, message: 'Unsupported laboratory collection.' });
    const records = await RoleRecord.find({ owner: req.user._id, collection }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: { items: records.map(toItem) } });
  } catch (error) { next(error); }
};

const replaceRecords = async (req, res, next) => {
  try {
    const { collection } = req.params;
    if (!COLLECTIONS.has(collection) || collection === 'profile') {
      return res.status(400).json({ success: false, message: 'Unsupported laboratory collection.' });
    }
    if (['samples', 'tests', 'results'].includes(collection)) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'CANONICAL_LAB_WORKFLOW_REQUIRED',
          message: 'Samples, custody/testing and laboratory results are managed by the canonical JeevRaksha v2 sample workflow.',
          details: { use: ['/api/v2/samples', '/api/v2/samples/:sampleId/custody', '/api/v2/samples/:sampleId/results', '/api/v2/lab-results'] },
        },
      });
    }
    const rawItems = Array.isArray(req.body?.items)
      ? req.body.items.filter((item) => item && typeof item === 'object').slice(0, 1000)
      : [];
    const rejected = [];
    const items = [];
    for (const raw of rawItems) {
      const item = { ...raw };
      delete item._ownerId;
      delete item._createdAt;
      delete item._updatedAt;

      if (collection === 'samples') {
        const sampleId = clean(item.sampleId || item.id);
        if (!sampleId) {
          rejected.push({ reason: 'Sample records must preserve the assigned sample ID.' });
          continue;
        }
        // A Laboratory can update only samples already imported/assigned to it. It cannot
        // create disconnected samples from the Laboratory UI.
        const linked = await RoleRecord.findOne({
          owner: req.user._id,
          collection: 'samples',
          $or: [
            ...(mongoose.isValidObjectId(item._recordId) ? [{ _id: item._recordId }] : []),
            { 'data.sampleId': sampleId },
            { 'data.id': sampleId },
          ],
        }).lean();
        if (!linked) {
          rejected.push({ sampleId, reason: 'Laboratory samples must originate from an assigned Veterinarian/Para-veterinary referral.' });
          continue;
        }
        Object.assign(item, { ...(linked.data || {}), ...item, sampleId, id: sampleId, laboratoryId: String(req.user._id) });
      }

      if (['tests', 'results'].includes(collection)) {
        const sampleId = clean(item.sampleId || item.sample);
        const linked = sampleId ? await RoleRecord.findOne({
          owner: req.user._id,
          collection: 'samples',
          $or: [{ 'data.sampleId': sampleId }, { 'data.id': sampleId }],
        }).lean() : null;
        if (!linked) {
          rejected.push({ sampleId, reason: 'Testing/result record must reference a sample assigned to this laboratory.' });
          continue;
        }
        Object.assign(item, { ...(linked.data || {}), ...item, sampleId: sampleId || linked.data?.sampleId, laboratoryId: String(req.user._id) });
        if (collection === 'tests') {
          item.id = clean(item.id) || `${sampleId}-TEST01`;
          if (!item.status) item.status = 'Under Testing';
        }
        if (collection === 'results') {
          const verification = lower(item.verificationStatus || item.verification || item.status);
          const publishable = ['verified', 'published', 'reported', 'completed', 'result available', 'result_available'].includes(verification)
            || Boolean(item.publish === true || item.isVerified === true);
          if (publishable) {
            const caseId = clean(item.caseId || linked.data?.caseId);
            if (!caseId) {
              rejected.push({ sampleId, reason: 'Published result is missing the canonical Case ID.' });
              continue;
            }
            const labReportId = clean(item.labReportId) || await nextLabReportId(caseId);
            item.labReportId = labReportId;
            item.resultId = clean(item.resultId) || labReportId;
            item.id = labReportId;
            item.verificationStatus = clean(item.verificationStatus) || 'Verified';
            item.status = 'Reported';
            item.reportedAt = item.reportedAt || new Date().toISOString();
          } else {
            item.id = clean(item.id) || `${sampleId}-DRAFT`;
          }
        }
      }
      items.push(item);
    }

    // Upsert only the records supplied by the current action. Never delete the entire
    // Laboratory collection: another referral/result can arrive between hydrate and save.
    const savedRecords = [];
    for (const data of items) {
      const recordId = clean(data._recordId);
      delete data._recordId;
      let filter = null;
      if (recordId && mongoose.isValidObjectId(recordId)) {
        filter = { _id: recordId, owner: req.user._id, collection };
      } else if (collection === 'samples') {
        filter = { owner: req.user._id, collection, $or: [{ 'data.sampleId': clean(data.sampleId) }, { 'data.id': clean(data.id) }] };
      } else if (collection === 'tests') {
        filter = { owner: req.user._id, collection, 'data.sampleId': clean(data.sampleId) };
      } else if (collection === 'results') {
        filter = { owner: req.user._id, collection, 'data.sampleId': clean(data.sampleId) };
      } else {
        filter = { owner: req.user._id, collection, 'data.id': clean(data.id) };
      }
      const saved = await RoleRecord.findOneAndUpdate(
        filter,
        { $set: { owner: req.user._id, role: req.user.role, collection, data } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      savedRecords.push(saved);
    }

    if (collection === 'tests') {
      for (const item of items) {
        const sampleId = clean(item.sampleId);
        if (!sampleId) continue;
        await RoleRecord.updateOne(
          { owner: req.user._id, collection: 'samples', $or: [{ 'data.sampleId': sampleId }, { 'data.id': sampleId }] },
          { $set: { 'data.status': clean(item.status || 'Under Testing'), 'data.testingStartedAt': item.testingStartedAt || item.startedAt || new Date().toISOString(), 'data.updatedAt': new Date().toISOString() } }
        );
      }
    }

    const downstream = collection === 'results' ? await mirrorResultsDownstream(req.user, items) : { mirrored: 0, rejected: [] };
    if (collection !== 'alerts') {
      await writeAudit(req.user, `LAB_${collection.toUpperCase()}_UPDATED`, { count: items.length, rejectedCount: rejected.length }, 'Laboratory');
    }
    return res.json({
      success: true,
      message: 'Laboratory records saved successfully.',
      data: {
        collection,
        items: savedRecords.map(toItem),
        count: savedRecords.length,
        rejected: [...rejected, ...(downstream.rejected || [])],
        mirroredToFarmerHealthRecords: downstream.mirrored || 0,
      },
    });
  } catch (error) { next(error); }
};

const saveProfile = async (req, res, next) => {
  try {
    const payload = req.body && typeof req.body === 'object' ? req.body : {};
    const profile = { ...(req.user.profile || {}), ...payload };
    const userFields = {};
    if (payload.fullName) userFields.fullName = clean(payload.fullName);
    if (payload.email) userFields.email = lower(payload.email);
    if (payload.mobile) userFields.mobile = clean(payload.mobile);
    userFields.profile = profile;

    const updated = await User.findByIdAndUpdate(req.user._id, { $set: userFields }, { new: true }).select('_id fullName email mobile role profile status').lean();
    const item = { ...profile, fullName: updated.fullName, email: updated.email || '', mobile: updated.mobile || '' };
    await RoleRecord.findOneAndUpdate(
      { owner: req.user._id, collection: 'profile' },
      { $set: { owner: req.user._id, role: req.user.role, collection: 'profile', data: item } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await writeAudit(req.user, 'PROFILE_UPDATED', { role: req.user.role }, 'Laboratory');
    return res.json({ success: true, message: 'Laboratory profile saved.', data: { item, user: updated } });
  } catch (error) { next(error); }
};

module.exports = { hydrate, listRecords, replaceRecords, saveProfile };
