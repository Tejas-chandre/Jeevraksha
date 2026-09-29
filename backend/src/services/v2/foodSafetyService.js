const RoleRecord = require('../../models/RoleRecord');
const { clean } = require('./domainUtils');
const { canonicalRole, CANONICAL_ROLES } = require('./permissionService');

const normalizeMrlRecord = (d = {}) => {
  const prescriptionDate = d.prescriptionDate ? new Date(d.prescriptionDate) : null;
  const withdrawalRaw = d.withdrawalPeriod ?? d.withdrawalDays ?? d.amuWithdrawalDays;
  const withdrawalDays = withdrawalRaw === '' || withdrawalRaw == null ? null : Number(withdrawalRaw);
  const validDate = prescriptionDate && !Number.isNaN(prescriptionDate.valueOf());
  const validWithdrawal = Number.isFinite(withdrawalDays) && withdrawalDays >= 0;
  const safeDate = validDate && validWithdrawal ? new Date(prescriptionDate.getTime() + withdrawalDays * 86400000) : null;
  const daysRemaining = safeDate ? Math.max(0, Math.ceil((safeDate.getTime() - Date.now()) / 86400000)) : null;
  const explicitStatus = clean(d.status).toUpperCase();
  const modelSaysSafe = ['SAFE', 'COMPLIANT'].includes(explicitStatus);
  const blockedStatus = ['UNSAFE', 'WITHHOLD', 'HIGH', 'VIOLATION', 'NON-COMPLIANT', 'NON_COMPLIANT'].includes(explicitStatus);
  const hasWithdrawalEvidence = Boolean(validDate && validWithdrawal && safeDate);
  const safe = hasWithdrawalEvidence && Date.now() >= safeDate.getTime() && modelSaysSafe && !blockedStatus;
  const incomplete = !hasWithdrawalEvidence;
  return {
    id: clean(d.id), caseId: clean(d.caseId), treatmentId: clean(d.treatmentId || d.prescriptionId), farmerId: clean(d.farmerId), farmerName: clean(d.farmerName),
    farmName: clean(d.farmName), district: clean(d.district), village: clean(d.village), animalId: clean(d.animalId), animalType: clean(d.animalType), productType: clean(d.tissue || d.productType),
    drug: clean(d.drug), prescriptionDate: validDate ? prescriptionDate.toISOString() : null, withdrawalPeriodDays: validWithdrawal ? withdrawalDays : null,
    safeDate: safeDate ? safeDate.toISOString() : null, daysRemaining,
    mrlLimit: d.mrlLimit ?? null, estimatedResidue: d.estimatedResidue ?? null, unit: clean(d.unit),
    decision: incomplete ? 'INCONCLUSIVE' : safe ? 'SAFE' : 'WITHHOLD',
    allowProcurement: safe,
    reason: incomplete
      ? 'Withdrawal information is incomplete or unverified. Product remains withheld until a valid treatment date and withdrawal period are recorded.'
      : clean(d.reason) || (safe ? 'Stored withdrawal period has completed and the recorded MRL assessment is compliant.' : 'Product remains withheld until the stored withdrawal gate and MRL assessment are satisfied.'),
    sourceModel: clean(d.model || 'MRL'),
  };
};

const dealerScope = async (actor) => {
  if (!actor?._id || canonicalRole(actor.role) !== CANONICAL_ROLES.DEALER) {
    throw Object.assign(new Error('Dealer identity is required.'), { statusCode: 403, code: 'DEALER_REQUIRED' });
  }
  const connected = await RoleRecord.find({ owner: actor._id, collection: 'farmers' }).select('data').lean();
  const farmerRefs = new Set();
  const farmRefs = new Set();
  connected.forEach((r) => {
    const d = r.data || {};
    [d.id, d._ownerId, d.ownerId, d.farmerId].map(clean).filter(Boolean).forEach((v) => farmerRefs.add(v));
    [d.farmId].map(clean).filter(Boolean).forEach((v) => farmRefs.add(v));
  });
  return {
    farmerRefs,
    farmRefs,
    state: clean(actor.profile?.state),
    district: clean(actor.profile?.district),
    village: clean(actor.profile?.village || actor.profile?.villageArea),
  };
};

const latestForDealer = async ({ actor, district = '', limit = 200 } = {}) => {
  const scope = await dealerScope(actor);
  const requestedDistrict = clean(district);
  if (scope.district && requestedDistrict && scope.district.toLowerCase() !== requestedDistrict.toLowerCase()) {
    throw Object.assign(new Error('Requested district is outside the Dealer procurement scope.'), { statusCode: 403, code: 'DEALER_SCOPE_DENIED' });
  }
  const effectiveDistrict = scope.district || requestedDistrict;
  const query = { collection: 'mrl_records' };
  if (effectiveDistrict) query['data.district'] = new RegExp(`^${effectiveDistrict.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const rows = await RoleRecord.find(query).sort({ createdAt: -1 }).limit(Math.min(Number(limit) || 200, 1000)).lean();
  const visible = rows.filter((r) => {
    const d = r.data || {};
    if (scope.farmerRefs.size || scope.farmRefs.size) {
      return scope.farmerRefs.has(clean(r.owner)) || scope.farmerRefs.has(clean(d.farmerId)) || scope.farmerRefs.has(clean(d.ownerId)) || scope.farmRefs.has(clean(d.farmId));
    }
    // Without explicit Farmer connections, a configured geographic scope is
    // required. Never expose the entire national clinical/food-safety store.
    if (effectiveDistrict) return clean(d.district).toLowerCase() === effectiveDistrict.toLowerCase();
    return false;
  });
  const latest = new Map();
  visible.forEach((r) => {
    const d = r.data || {};
    const key = `${clean(d.farmerId || r.owner)}:${clean(d.animalId)}:${clean(d.tissue || d.productType)}`;
    if (!latest.has(key)) latest.set(key, { ...d, farmerId: clean(d.farmerId || r.owner) });
  });
  return [...latest.values()].map(normalizeMrlRecord);
};

module.exports = { normalizeMrlRecord, latestForDealer, dealerScope };
