const mongoose = require('mongoose');
const User = require('../models/User');
const RoleRecord = require('../models/RoleRecord');

const clean = (v) => (v == null ? '' : String(v).trim());
const lower = (v) => clean(v).toLowerCase();
const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const rolePermissions = [
  { role: 'Farmer', permissions: ['Manage own farm/livestock', 'Report health & mortality', 'View vaccination/health history', 'Request veterinary assistance'] },
  { role: 'Paraveterinary Worker', permissions: ['Assigned farmer access', 'Field assessments', 'Sample collection', 'Vaccination/follow-up records'] },
  { role: 'Veterinarian', permissions: ['Clinical case review', 'Diagnosis/treatment', 'Lab referral', 'Case escalation & follow-up'] },
  { role: 'Laboratory Officer', permissions: ['Receive samples', 'Record testing workflow', 'Publish verified results'] },
  { role: 'Government Veterinary Authority', permissions: ['Jurisdiction analytics', 'Disease surveillance', 'Risk monitoring', 'Decision-support reporting'] },
  { role: 'System Authority', permissions: ['User administration', 'RBAC oversight', 'Service monitoring', 'Audit/settings administration'] },
  { role: 'Dealer', permissions: ['Authorized procurement/compliance workspace'] },
];

const audit = async (actor, action, details = {}) => {
  try {
    await RoleRecord.create({
      owner: actor._id,
      role: actor.role,
      collection: 'audit_logs',
      data: {
        action,
        actorId: String(actor._id),
        actorName: actor.fullName,
        actorRole: actor.role,
        result: 'Success',
        source: 'System Authority',
        details,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('[JeevRaksha] Failed to write audit log:', error.message);
  }
};

const overview = async (req, res, next) => {
  try {
    const [users, records, auditCount] = await Promise.all([
      User.countDocuments({}),
      RoleRecord.countDocuments({}),
      RoleRecord.countDocuments({ collection: 'audit_logs' }),
    ]);
    const roleCounts = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }, { $sort: { count: -1 } }]);
    return res.json({ success: true, data: {
      metrics: { users, roles: roleCounts.length, records, auditEvents: auditCount },
      roleCounts: roleCounts.map((x) => ({ role: x._id, count: x.count })),
      services: [
        { key: 'api', name: 'Application API', status: 'Operational', detail: 'Express service responding' },
        { key: 'database', name: 'MongoDB / data service', status: mongoose.connection.readyState === 1 ? 'Operational' : 'Degraded', detail: mongoose.connection.readyState === 1 ? 'Database connected' : 'Database not connected' },
        { key: 'auth', name: 'Authentication service', status: process.env.JWT_ACCESS_SECRET ? 'Operational' : 'Configuration Required', detail: 'JWT access-token service' },
        { key: 'ml', name: 'ML services', status: 'Available', detail: 'MRL/AMU model endpoints registered' },
      ],
    } });
  } catch (error) { next(error); }
};

const listUsers = async (req, res, next) => {
  try {
    const q = clean(req.query.q); const role = clean(req.query.role); const status = clean(req.query.status);
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(10, Number.parseInt(req.query.limit, 10) || 25));
    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { mobile: rx }];
    }
    const [users, total] = await Promise.all([
      User.find(filter).select('_id fullName email mobile role status profile createdAt lastLoginAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    const items = users.map((u) => ({
      id: String(u._id), fullName: u.fullName, email: u.email || '', mobile: u.mobile, role: u.role, status: u.status,
      location: [u.profile?.village || u.profile?.villageArea, u.profile?.district, u.profile?.state].filter(Boolean).join(', '),
      createdAt: u.createdAt, lastLoginAt: u.lastLoginAt,
    }));
    return res.json({ success: true, data: { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) { next(error); }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const nextStatus = lower(req.body?.status);
    if (!['active', 'pending', 'suspended', 'disabled'].includes(nextStatus)) return res.status(400).json({ success: false, message: 'Invalid user status.' });
    if (String(req.params.userId) === String(req.user._id) && nextStatus !== 'active') return res.status(400).json({ success: false, message: 'You cannot suspend or disable your own System Authority account.' });
    const user = await User.findByIdAndUpdate(req.params.userId, { $set: { status: nextStatus } }, { new: true, runValidators: true }).select('_id fullName role status email mobile').lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    await audit(req.user, 'USER_STATUS_CHANGED', { userId: String(user._id), status: nextStatus });
    return res.json({ success: true, message: 'User status updated.', data: { item: { ...user, id: String(user._id) } } });
  } catch (error) { next(error); }
};

const roles = async (req, res) => res.json({ success: true, data: { items: rolePermissions } });

const monitoring = async (req, res, next) => {
  try {
    const dbStatus = mongoose.connection.readyState === 1 ? 'Operational' : 'Degraded';
    const latestRecord = await RoleRecord.findOne({}).sort({ updatedAt: -1 }).select('updatedAt').lean();
    return res.json({ success: true, data: { items: [
      { key: 'auth', name: 'Authentication service', description: 'Login, signup, sessions and OTP', status: process.env.JWT_ACCESS_SECRET ? 'Operational' : 'Configuration Required' },
      { key: 'database', name: 'MongoDB / data service', description: 'Central application database connectivity', status: dbStatus, detail: latestRecord?.updatedAt ? `Last data update ${latestRecord.updatedAt.toISOString()}` : '' },
      { key: 'api', name: 'Application API', description: 'JeevRaksha backend services', status: 'Operational', detail: `Process uptime ${Math.floor(process.uptime())}s` },
      { key: 'ml', name: 'ML services', description: 'Prediction and intelligence endpoints', status: 'Available' },
    ] } });
  } catch (error) { next(error); }
};

const auditLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(10, Number.parseInt(req.query.limit, 10) || 50));
    const [records, total] = await Promise.all([
      RoleRecord.find({ collection: 'audit_logs' }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      RoleRecord.countDocuments({ collection: 'audit_logs' }),
    ]);
    const actorIds = [...new Set(records.map((r) => String(r.owner)).filter((id) => mongoose.isValidObjectId(id)))];
    const actors = actorIds.length ? await User.find({ _id: { $in: actorIds } }).select('_id fullName role').lean() : [];
    const actorMap = new Map(actors.map((u) => [String(u._id), u]));
    const items = records.map((r) => {
      const d = r.data || {}; const a = actorMap.get(String(r.owner));
      return { id: String(r._id), time: d.createdAt || r.createdAt, user: d.actorName || a?.fullName || '', role: d.actorRole || a?.role || r.role, action: d.action || 'Administrative action', source: d.source || 'JeevRaksha', result: d.result || 'Recorded', details: d.details || {} };
    });
    return res.json({ success: true, data: { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  } catch (error) { next(error); }
};

const getSettings = async (req, res, next) => {
  try {
    const record = await RoleRecord.findOne({ owner: req.user._id, collection: 'system_settings' }).lean();
    return res.json({ success: true, data: { item: record?.data || { notifications: true, language: 'English', maintenanceMode: false } } });
  } catch (error) { next(error); }
};

const saveSettings = async (req, res, next) => {
  try {
    const payload = {
      notifications: req.body?.notifications !== false,
      language: ['English', 'Marathi', 'Hindi'].includes(req.body?.language) ? req.body.language : 'English',
      maintenanceMode: Boolean(req.body?.maintenanceMode),
      updatedAt: new Date().toISOString(),
    };
    await RoleRecord.findOneAndUpdate(
      { owner: req.user._id, collection: 'system_settings' },
      { $set: { owner: req.user._id, role: req.user.role, collection: 'system_settings', data: payload } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await audit(req.user, 'SYSTEM_SETTINGS_UPDATED', { maintenanceMode: payload.maintenanceMode, language: payload.language });
    return res.json({ success: true, message: 'System settings saved.', data: { item: payload } });
  } catch (error) { next(error); }
};

module.exports = { overview, listUsers, updateUserStatus, roles, monitoring, auditLogs, getSettings, saveSettings };
