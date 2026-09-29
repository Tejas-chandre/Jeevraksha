const mongoose = require('mongoose');
const crypto = require('crypto');
const RoleRecord = require('../models/RoleRecord');
const User = require('../models/User');
const Farm = require('../models/Farm');
const Vaccination = require('../models/Vaccination');
const Counter = require('../models/Counter');
const Case = require('../models/Case');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const { normalizeRole } = require('../utils/roles');

const clean = (value) => (value == null ? '' : String(value).trim());
const lower = (value) => clean(value).toLowerCase();
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LAB_ROLES = ['Laboratory Officer', 'laboratory_officer', 'laboratory'];

const stableId = (prefix) => `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

/**
 * Atomically allocates a monotonically increasing sequence. The Counter
 * collection is the only place where official sequential identifiers are
 * generated. This avoids the read-latest/increment race condition.
 */
const nextSequence = async (key, { session = null } = {}) => {
  const options = { upsert: true, new: true, setDefaultsOnInsert: true };
  if (session) options.session = session;
  const counter = await Counter.findOneAndUpdate(
    { key: clean(key) },
    { $inc: { sequence: 1 } },
    options
  );
  return counter.sequence;
};

const generateCanonicalCaseId = async ({ session = null } = {}) => {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const sequence = await nextSequence(`case:${year}`, { session });
    if (sequence > 999999) {
      throw Object.assign(new Error(`Case sequence exhausted for ${year}.`), { statusCode: 503, code: 'CASE_SEQUENCE_EXHAUSTED' });
    }
    const caseId = `JR-${year}-${String(sequence).padStart(6, '0')}`;
    const [caseExists, legacyExists] = await Promise.all([
      Case.exists({ caseId }).session(session || null),
      RoleRecord.exists({ collection: { $in: ['health_reports', 'mortality_reports'] }, $or: [{ 'data.caseId': caseId }, { 'data.reportId': caseId }] }).session(session || null),
    ]);
    if (!caseExists && !legacyExists) return caseId;
  }
  throw Object.assign(new Error('Unable to allocate a unique Case ID.'), { statusCode: 503, code: 'CASE_ID_ALLOCATION_FAILED' });
};

const nextCaseScopedId = async (caseId, suffix, { session = null } = {}) => {
  const safeCaseId = clean(caseId);
  if (!/^JR-\d{4}-\d{6}$/.test(safeCaseId)) {
    throw Object.assign(new Error('A valid canonical Case ID is required.'), { statusCode: 400, code: 'INVALID_CASE_ID' });
  }
  const sequence = await nextSequence(`${suffix.toLowerCase()}:${safeCaseId}`, { session });
  return `${safeCaseId}-${suffix}${String(sequence).padStart(2, '0')}`;
};

const nextSampleId = (caseId, options = {}) => nextCaseScopedId(caseId, 'S', options);
const nextLabReportId = (caseId, options = {}) => nextCaseScopedId(caseId, 'LAB', options);
const nextTreatmentId = (caseId, options = {}) => nextCaseScopedId(caseId, 'T', options);
const nextFollowUpId = (caseId, options = {}) => nextCaseScopedId(caseId, 'F', options);

const appendTimelineEvent = (data, event) => {
  const target = data || {};
  target.timeline = Array.isArray(target.timeline) ? target.timeline : [];
  const normalized = {
    stage: clean(event.stage),
    date: event.date || event.occurredAt || new Date().toISOString(),
    details: clean(event.details),
    eventKey: clean(event.eventKey || event.eventId),
    caseId: clean(event.caseId || target.caseId || target.reportId),
    sampleId: clean(event.sampleId),
    actorId: clean(event.actorId),
    actorRole: clean(event.actorRole),
    ...(event.metadata && typeof event.metadata === 'object' ? { metadata: event.metadata } : {}),
  };
  const key = normalized.eventKey || [normalized.stage, normalized.sampleId, normalized.actorId, normalized.date].filter(Boolean).join('|');
  const index = target.timeline.findIndex((item) => clean(item?.eventKey) === key);
  normalized.eventKey = key;
  if (index >= 0) target.timeline[index] = { ...target.timeline[index], ...normalized };
  else target.timeline.push(normalized);
  return target;
};

const normalizeSeverity = (value) => {
  const raw = clean(value).toUpperCase();
  if (['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'].includes(raw)) return raw;
  if (raw === 'WARNING' || raw === 'ATTENTION REQUIRED') return 'MEDIUM';
  return 'INFO';
};

const writeAudit = async (actor, action, details = {}, source = 'JeevRaksha', context = {}) => {
  try {
    if (!actor?._id) return null;
    const caseId = clean(details.caseId || details.reportId || context.caseId);
    const objectId = clean(details.objectId || details.sampleId || details.treatmentId || details.userId || details.zoneId || details.campaignId || caseId);
    const objectType = clean(details.objectType || context.objectType || (caseId ? 'Case' : ''));
    const audit = await AuditLog.create({
      auditId: stableId('AUD'),
      actor: actor._id,
      actorRole: clean(actor.role),
      actorName: clean(actor.fullName),
      action: clean(action),
      objectType,
      objectId,
      caseId,
      source,
      result: 'SUCCESS',
      metadata: details,
      requestId: clean(context.requestId || actor.requestId),
      ipHash: clean(context.ipHash),
    });

    // Compatibility mirror for existing System Authority screens. The
    // first-class AuditLog model is authoritative for new code.
    await RoleRecord.create({
      owner: actor._id,
      role: actor.role,
      collection: 'audit_logs',
      data: {
        id: audit.auditId,
        auditId: audit.auditId,
        action: audit.action,
        actorId: String(actor._id),
        actorName: clean(actor.fullName),
        actorRole: actor.role,
        source,
        result: 'Success',
        details,
        caseId,
        createdAt: audit.createdAt.toISOString(),
      },
    });
    return audit;
  } catch (error) {
    console.error('[JeevRaksha] Audit write failed:', error.message);
    return null;
  }
};

const writeNotification = async (ownerOrUser, payload = {}) => {
  try {
    const user = ownerOrUser?._id
      ? ownerOrUser
      : (mongoose.isValidObjectId(ownerOrUser)
        ? await User.findById(ownerOrUser).select('_id role fullName').lean()
        : null);
    if (!user?._id) return null;

    const notificationKey = clean(payload.notificationKey || [payload.type || 'notification', payload.caseId, payload.sampleId, payload.status].filter(Boolean).join(':'));
    const severity = normalizeSeverity(payload.severity || payload.priority);
    const now = new Date();
    const update = {
      recipient: user._id,
      recipientRole: clean(user.role),
      type: clean(payload.type || 'Notification'),
      severity,
      title: clean(payload.title || 'JeevRaksha update'),
      message: clean(payload.message || payload.description || 'JeevRaksha update'),
      caseId: clean(payload.caseId || payload.relatedTo),
      sampleId: clean(payload.sampleId),
      entityType: clean(payload.entityType),
      entityId: clean(payload.entityId || payload.relatedTo),
      status: clean(payload.status).toUpperCase() === 'READ' ? 'READ' : 'UNREAD',
      readAt: clean(payload.status).toUpperCase() === 'READ' ? now : null,
      deliveryState: 'IN_APP',
      deliveryChannels: ['IN_APP'],
      metadata: payload.metadata || {},
    };

    let notification;
    if (notificationKey) {
      notification = await Notification.findOneAndUpdate(
        { recipient: user._id, notificationKey },
        {
          $set: update,
          $setOnInsert: { notificationId: stableId('NTF'), notificationKey },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      );
    } else {
      notification = await Notification.create({ notificationId: stableId('NTF'), notificationKey: '', ...update });
    }

    const legacyData = {
      id: notification.notificationId,
      notificationId: notification.notificationId,
      notificationKey,
      title: notification.title,
      message: notification.message,
      description: notification.message,
      type: notification.type,
      severity: notification.severity,
      priority: notification.severity,
      status: notification.status === 'READ' ? 'Read' : 'Unread',
      caseId: notification.caseId,
      sampleId: notification.sampleId,
      relatedTo: notification.entityId || notification.caseId || notification.sampleId,
      createdAt: notification.createdAt.toISOString(),
      updatedAt: notification.updatedAt.toISOString(),
    };
    if (notificationKey) {
      await RoleRecord.findOneAndUpdate(
        { owner: user._id, collection: 'alerts', 'data.notificationKey': notificationKey },
        { $set: { owner: user._id, role: user.role, collection: 'alerts', data: legacyData } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } else {
      await RoleRecord.create({ owner: user._id, role: user.role, collection: 'alerts', data: legacyData });
    }
    return notification;
  } catch (error) {
    console.error('[JeevRaksha] Notification write failed:', error.message);
    return null;
  }
};

const locationOf = (source = {}) => {
  const p = source.profile || source;
  const nested = source.location && typeof source.location === 'object' ? source.location : {};
  const geography = source.geography && typeof source.geography === 'object' ? source.geography : {};
  const latitude = Number(nested.latitude ?? nested.lat ?? p.latitude ?? p.lat ?? source.latitude ?? source.lat);
  const longitude = Number(nested.longitude ?? nested.lng ?? nested.lon ?? p.longitude ?? p.lng ?? p.lon ?? source.longitude ?? source.lng ?? source.lon);
  const coordinates = Array.isArray(nested.coordinates) && nested.coordinates.length >= 2
    ? nested.coordinates.map(Number)
    : (Array.isArray(p.coordinates) && p.coordinates.length >= 2
      ? p.coordinates.map(Number)
      : (Number.isFinite(latitude) && Number.isFinite(longitude) ? [longitude, latitude] : null));

  return {
    state: clean(geography.state || nested.state || p.state || source.state),
    district: clean(geography.district || nested.district || p.district || source.district),
    taluka: clean(geography.block || geography.taluka || nested.taluka || nested.block || nested.tehsil || p.taluka || p.block || p.tehsil || source.taluka || source.block || source.tehsil),
    village: clean(geography.village || nested.village || nested.villageArea || nested.assignedArea || p.village || p.villageArea || p.assignedArea || p.villageCity || source.village || source.villageArea),
    coordinates,
  };
};

const haversineKm = (coord1, coord2, lat2Arg, lon2Arg) => {
  let lon1, lat1, lon2, lat2;
  if (lat2Arg !== undefined && lon2Arg !== undefined) {
    if (coord1 === null || coord1 === undefined || coord2 === null || coord2 === undefined) return null;
    lat1 = Number(coord1);
    lon1 = Number(coord2);
    lat2 = Number(lat2Arg);
    lon2 = Number(lon2Arg);
  } else if (Array.isArray(coord1) && Array.isArray(coord2)) {
    if (coord1.length < 2 || coord2.length < 2 || coord1.some((v) => v === null || v === undefined) || coord2.some((v) => v === null || v === undefined)) return null;
    [lon1, lat1] = coord1.map(Number);
    [lon2, lat2] = coord2.map(Number);
  } else {
    return null;
  }
  if (![lon1, lat1, lon2, lat2].every(Number.isFinite)) return null;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const p = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(p), Math.sqrt(1 - p));
};

const locationScore = (candidate, target) => {
  const c = locationOf(candidate);
  const t = locationOf(target);
  let score = 0;
  if (t.state && c.state && lower(t.state) === lower(c.state)) score += 10;
  if (t.district && c.district && lower(t.district) === lower(c.district)) score += 25;
  if (t.taluka && c.taluka && lower(t.taluka) === lower(c.taluka)) score += 35;
  if (t.village && c.village && lower(t.village) === lower(c.village)) score += 45;
  return score;
};

const resolveLaboratory = async ({ requestedLabId, requestedLabName, location, candidateLabs } = {}) => {
  const caseLoc = locationOf(location || {});
  const labs = candidateLabs || (await User.find({ role: { $in: LAB_ROLES }, status: 'active' }).select('_id fullName role profile').limit(200).lean());
  if (!labs || !labs.length) return null;

  // Filter ONLY labs strictly in the SAME TALUKA as the case location (NEVER cross taluka)
  const sameTalukaLabs = labs.filter((lab) => {
    const lLoc = locationOf(lab);
    if (caseLoc.taluka) {
      if (!lLoc.taluka || lower(lLoc.taluka) !== lower(caseLoc.taluka)) return false;
    }
    if (caseLoc.district && lLoc.district) {
      if (lower(lLoc.district) !== lower(caseLoc.district)) return false;
    }
    return true;
  });

  if (!sameTalukaLabs.length) return null; // No eligible lab in same taluka

  // If specific lab ID requested, verify it is in the same taluka
  if (requestedLabId && mongoose.isValidObjectId(requestedLabId)) {
    const exact = sameTalukaLabs.find((l) => String(l._id) === String(requestedLabId));
    if (exact) return exact;
    return null; // Reject lab outside the case taluka
  }

  const requested = lower(requestedLabName);
  if (requested) {
    const byName = sameTalukaLabs.find((lab) => [lab.fullName, lab.profile?.labName, lab.profile?.laboratoryName, lab.profile?.labId, lab.profile?.laboratoryId]
      .filter(Boolean).some((value) => lower(value).includes(requested) || requested.includes(lower(value))));
    if (byName) return byName;
  }

  // Location hierarchy: SAME VILLAGE + SAME TALUKA -> nearby village + SAME TALUKA -> no eligible lab
  const sameVillageLabs = sameTalukaLabs.filter((lab) => {
    const lLoc = locationOf(lab);
    return caseLoc.village && lLoc.village && lower(lLoc.village) === lower(caseLoc.village);
  });

  if (sameVillageLabs.length > 0) {
    return sameVillageLabs.sort((a, b) => {
      const distA = haversineKm(locationOf(a).coordinates, caseLoc.coordinates) ?? Infinity;
      const distB = haversineKm(locationOf(b).coordinates, caseLoc.coordinates) ?? Infinity;
      return distA - distB || String(a._id).localeCompare(String(b._id));
    })[0];
  }

  // Fallback to nearby village in the SAME TALUKA
  return sameTalukaLabs.sort((a, b) => {
    const distA = haversineKm(locationOf(a).coordinates, caseLoc.coordinates) ?? Infinity;
    const distB = haversineKm(locationOf(b).coordinates, caseLoc.coordinates) ?? Infinity;
    return distA - distB || String(a._id).localeCompare(String(b._id));
  })[0];
};

const resolveFarmerLivestock = async (farmerId, candidateId) => {
  const id = clean(candidateId);
  if (!mongoose.isValidObjectId(farmerId) || !id) return null;
  const clauses = [
    { 'data.id': id }, { 'data.animalId': id }, { 'data.tagId': id },
    { 'data.tagNumber': id }, { 'data.billaNumber': id }, { 'data._recordId': id },
  ];
  if (mongoose.isValidObjectId(id)) clauses.unshift({ _id: id });
  return RoleRecord.findOne({ owner: farmerId, collection: 'livestock', $or: clauses }).lean();
};

const syncClinicalVaccination = async ({ farmerId, actor, item, sourceCollection = 'vaccinations' }) => {
  const vaccineName = clean(item?.vaccineName || item?.vaccine || item?.disease || item?.title);
  const dateValue = item?.date || item?.administeredDate || item?.vaccinationDate || item?.scheduledDate;
  const animalCandidate = item?.animalRecordId || item?.animalId || item?.animalTag || item?.tagNumber;
  if (!mongoose.isValidObjectId(farmerId) || !vaccineName || !dateValue || !animalCandidate) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.valueOf())) return null;
  const animalRecord = await resolveFarmerLivestock(farmerId, animalCandidate);
  if (!animalRecord) return null;
  const a = animalRecord.data || {};
  const farm = await Farm.findOne({ owner: farmerId, status: 'active' }).sort({ createdAt: 1 }).lean();
  const sourceRecordId = clean(item?._recordId || item?.id || item?.sourceRecordId || `${sourceCollection}:${item?.caseId || ''}:${vaccineName}:${date.toISOString()}`);
  const payload = {
    owner: farmerId,
    farm: farm?._id || null,
    animalRecordId: String(animalRecord._id),
    animalId: clean(a.animalId || a.id || a.tagId || animalRecord._id),
    tagNumber: clean(a.tagNumber || a.billaNumber || a.tagId),
    animalName: clean(a.name),
    species: clean(a.species || a.category || item?.species || 'Livestock'),
    breed: clean(a.breed),
    age: clean(a.age),
    gender: clean(a.gender || a.sex || 'Unknown'),
    vaccineName,
    date,
    nextDueDate: item?.nextDueDate ? new Date(item.nextDueDate) : null,
    dose: clean(item?.dose),
    route: clean(item?.route),
    batchNumber: clean(item?.batchNumber || item?.batchNo),
    administeredBy: clean(item?.administeredBy || actor?.fullName),
    notes: clean(item?.notes || item?.description),
    caseId: clean(item?.caseId),
    sourceRole: normalizeRole(actor?.role),
    sourceRecordId,
    administeredByUser: actor?._id || null,
  };
  if (payload.nextDueDate && Number.isNaN(payload.nextDueDate.valueOf())) payload.nextDueDate = null;
  return Vaccination.findOneAndUpdate(
    { owner: farmerId, sourceRole: payload.sourceRole, sourceRecordId },
    { $set: payload },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
};

module.exports = {
  clean,
  lower,
  nextSequence,
  generateCanonicalCaseId,
  nextCaseScopedId,
  nextSampleId,
  nextLabReportId,
  nextTreatmentId,
  nextFollowUpId,
  appendTimelineEvent,
  writeAudit,
  writeNotification,
  resolveLaboratory,
  resolveFarmerLivestock,
  syncClinicalVaccination,
  locationOf,
  locationScore,
  haversineKm,
};
