const User = require('../../models/User');
const RoleRecord = require('../../models/RoleRecord');
const Alert = require('../../models/Alert');
const { writeNotification, writeAudit } = require('../integrationService');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');
const { clean, randomId, lower } = require('./domainUtils');
const { findCaseRecord, canAccessCase, sameJurisdiction } = require('./caseService');

const roleAliases = {
  [CANONICAL_ROLES.FARMER]: ['Farmer', 'farmer'],
  [CANONICAL_ROLES.DEALER]: ['Dealer', 'dealer'],
  [CANONICAL_ROLES.VETERINARIAN]: ['Veterinarian', 'veterinarian'],
  [CANONICAL_ROLES.PARAVETERINARY]: ['Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'],
  [CANONICAL_ROLES.LABORATORY]: ['Laboratory Officer', 'laboratory_officer', 'laboratory'],
  [CANONICAL_ROLES.GOVERNMENT]: ['Government Veterinary Authority', 'government_veterinary_authority', 'government', 'support_authority'],
  [CANONICAL_ROLES.SYSTEM]: ['System Authority', 'system_authority', 'system', 'administrator'],
};

const jurisdictionMatches = (user, geography = {}) => {
  const p = user?.profile || {};
  const pairs = [
    [p.state, geography.state],
    [p.district, geography.district],
    [p.block || p.taluka || p.tehsil, geography.block],
    [p.village || p.villageArea, geography.village],
  ];
  return pairs.every(([scope, value]) => !clean(scope) || (clean(value) && lower(scope) === lower(value)));
};

const resolveRecipients = async ({ recipientRole, recipientUserId, geography = {}, limit = 50 } = {}) => {
  if (recipientUserId) {
    const user = await User.findById(recipientUserId).select('_id role fullName profile status').lean();
    return user?.status === 'active' ? [user] : [];
  }
  const canonical = canonicalRole(recipientRole);
  const aliases = roleAliases[canonical] || [recipientRole].filter(Boolean);
  if (!aliases.length) return [];
  const users = await User.find({ role: { $in: aliases }, status: 'active' }).select('_id role fullName profile').limit(250).lean();
  return users.filter((u) => jurisdictionMatches(u, geography)).slice(0, limit);
};

const createAlert = async ({
  actor = null,
  type,
  severity = 'MEDIUM',
  title = 'JeevRaksha alert',
  message = '',
  caseId = '',
  animalId = '',
  clusterId = '',
  recipientRole = '',
  recipientUserId = '',
  geography = {},
  slaMinutes = null,
  metadata = {},
  isDemo = false,
  dedupeKey = '',
}) => {
  const normalizedType = clean(type || 'ALERT').toUpperCase();
  const normalizedSeverity = clean(severity || 'MEDIUM').toUpperCase();
  if (actor?._id) {
    const actorRole = canonicalRole(actor.role);
    if (actorRole !== CANONICAL_ROLES.SYSTEM) {
      if (clean(caseId)) {
        const caseRecord = await findCaseRecord(caseId);
        if (!caseRecord) throw Object.assign(new Error('Alert case not found.'), { statusCode: 404, code: 'CASE_NOT_FOUND' });
        if (!(await canAccessCase(actor, caseRecord))) throw Object.assign(new Error('You are not authorized to create an alert for this case.'), { statusCode: 403, code: 'CASE_ACCESS_DENIED' });
      } else if (actorRole === CANONICAL_ROLES.GOVERNMENT) {
        if (!sameJurisdiction(actor.profile || {}, geography || {})) throw Object.assign(new Error('Alert geography is outside your jurisdiction.'), { statusCode: 403, code: 'JURISDICTION_DENIED' });
      } else if (actorRole === CANONICAL_ROLES.VETERINARIAN) {
        throw Object.assign(new Error('Veterinarian-created central alerts must reference an authorized case.'), { statusCode: 400, code: 'ALERT_CASE_REQUIRED' });
      }
    }
  }
  if (!['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(normalizedSeverity)) {
    throw Object.assign(new Error('Invalid alert severity.'), { statusCode: 400, code: 'INVALID_ALERT_SEVERITY' });
  }
  const recipients = await resolveRecipients({ recipientRole, recipientUserId, geography });
  const created = [];
  for (const user of recipients) {
    const key = clean(dedupeKey || `${normalizedType}:${caseId || clusterId || animalId || title}:${user._id}`);
    let alert = key ? await Alert.findOne({ dedupeKey: key }) : null;
    if (!alert) {
      alert = await Alert.create({
        alertId: randomId('ALT'),
        dedupeKey: key,
        type: normalizedType,
        severity: normalizedSeverity,
        title: clean(title),
        message: clean(message || title),
        caseId: clean(caseId),
        animalId: clean(animalId),
        clusterId: clean(clusterId),
        recipientRole: canonicalRole(user.role),
        recipientUser: user._id,
        geography,
        slaMinutes: slaMinutes == null ? null : Number(slaMinutes),
        metadata,
        isDemo: Boolean(isDemo),
      });
    }
    await writeNotification(user, {
      notificationKey: `alert:${alert.alertId}`,
      title,
      message,
      type: normalizedType,
      severity: normalizedSeverity,
      caseId,
      entityType: clusterId ? 'Cluster' : animalId ? 'Animal' : 'Case',
      entityId: clusterId || animalId || caseId,
    });
    created.push(alert.toObject());
  }
  if (actor?._id) await writeAudit(actor, 'ALERT_CREATED', {
    type: normalizedType,
    severity: normalizedSeverity,
    caseId,
    recipientRole,
    recipientCount: created.length,
  }, 'JeevRaksha 2.0');
  return { alertId: created[0]?.alertId || '', recipientCount: created.length, alerts: created };
};

const acknowledgeAlert = async ({ alertId, actor, resolution = '' }) => {
  const role = canonicalRole(actor?.role);
  const filter = { alertId: clean(alertId) };
  if (role !== CANONICAL_ROLES.SYSTEM) filter.recipientUser = actor._id;
  const alert = await Alert.findOne(filter);
  if (!alert) throw Object.assign(new Error('Alert not found for this user.'), { statusCode: 404, code: 'ALERT_NOT_FOUND' });
  alert.status = resolution ? 'RESOLVED' : 'ACKNOWLEDGED';
  alert.acknowledgedBy = actor._id;
  alert.acknowledgedAt = new Date();
  alert.resolution = clean(resolution);
  await alert.save();
  await writeAudit(actor, resolution ? 'ALERT_RESOLVED' : 'ALERT_ACKNOWLEDGED', { alertId, resolution }, 'JeevRaksha 2.0');
  return alert.toObject();
};

const listAlerts = async ({ actor, status = '', severity = '', caseId = '', page = 1, limit = 50 } = {}) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const role = canonicalRole(actor?.role);
  const query = role === CANONICAL_ROLES.SYSTEM
    ? {}
    : { $or: [{ recipientUser: actor._id }, { recipientRole: role, recipientUser: null }] };
  if (status) query.status = clean(status).toUpperCase();
  if (severity) query.severity = clean(severity).toUpperCase();
  if (caseId) query.caseId = clean(caseId);
  const [items, total] = await Promise.all([
    Alert.find(query).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    Alert.countDocuments(query),
  ]);
  return { items, total, page: safePage, limit: safeLimit, pages: Math.ceil(total / safeLimit) };
};

module.exports = { createAlert, acknowledgeAlert, listAlerts, resolveRecipients, jurisdictionMatches, roleAliases };
