const { clean, lower } = require('./domainUtils');

const CANONICAL_ROLES = Object.freeze({
  FARMER: 'Farmer',
  DEALER: 'Dealer',
  VETERINARIAN: 'Veterinarian',
  PARAVETERINARY: 'Paraveterinary Worker',
  LABORATORY: 'Laboratory / Diagnostic Center',
  GOVERNMENT: 'Government Veterinary Authority',
  SYSTEM: 'System Authority / Administrator',
});

const canonicalRole = (role) => {
  const r = lower(role).replace(/[\s_-]+/g, '_');
  if (r.includes('farmer')) return CANONICAL_ROLES.FARMER;
  if (r.includes('dealer')) return CANONICAL_ROLES.DEALER;
  if ((r.includes('para') && r.includes('vet')) || r.includes('paraveterinary')) return CANONICAL_ROLES.PARAVETERINARY;
  if (r === 'veterinarian' || (r.includes('vet') && !r.includes('government'))) return CANONICAL_ROLES.VETERINARIAN;
  if (r.includes('lab')) return CANONICAL_ROLES.LABORATORY;
  if (r.includes('government') || r.includes('support_authority')) return CANONICAL_ROLES.GOVERNMENT;
  if (r.includes('system') || r.includes('administrator') || r === 'admin') return CANONICAL_ROLES.SYSTEM;
  return clean(role);
};

const PERMISSIONS = Object.freeze({
  [CANONICAL_ROLES.FARMER]: new Set(['animal:read-own', 'fingerprint:read-own', 'case:read-own', 'case:create-own', 'telemetry:write-own', 'advisory:read', 'sync:write-own', 'followup:manage']),
  [CANONICAL_ROLES.DEALER]: new Set(['food-safety:read', 'milk:write', 'milk:read', 'alert:read-own']),
  [CANONICAL_ROLES.VETERINARIAN]: new Set(['case:read-assigned', 'risk:read-assigned', 'risk:verify', 'fingerprint:read-assigned', 'telemetry:read-assigned', 'telemetry:write-assigned', 'sample:manage', 'treatment:manage', 'followup:manage', 'advisory:manage']),
  [CANONICAL_ROLES.PARAVETERINARY]: new Set(['case:read-assigned', 'risk:read-assigned', 'fingerprint:read-assigned', 'telemetry:read-assigned', 'telemetry:write-assigned', 'sample:manage', 'followup:manage', 'offline:sync']),
  [CANONICAL_ROLES.LABORATORY]: new Set(['case:read-sample', 'sample:manage', 'lab:result', 'alert:read-own']),
  [CANONICAL_ROLES.GOVERNMENT]: new Set(['surveillance:read', 'case:read-jurisdiction', 'cluster:manage', 'containment:manage', 'campaign:manage', 'early-warning:manage', 'report:generate']),
  [CANONICAL_ROLES.SYSTEM]: new Set(['*']),
});

const hasPermission = (user, permission) => {
  const role = canonicalRole(user?.role);
  const set = PERMISSIONS[role];
  return Boolean(set && (set.has('*') || set.has(permission)));
};

const requirePermission = (...permissions) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required.' });
  if (permissions.some((permission) => hasPermission(req.user, permission))) return next();
  return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
};

module.exports = { CANONICAL_ROLES, canonicalRole, PERMISSIONS, hasPermission, requirePermission };
