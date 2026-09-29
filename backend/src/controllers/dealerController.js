const User = require('../models/User');
const Farm = require('../models/Farm');
const Animal = require('../models/Animal');
const RoleRecord = require('../models/RoleRecord');

const FARMER_ROLES = ['Farmer', 'farmer'];
const clean = (v) => (v == null ? '' : String(v).trim());
const lower = (v) => clean(v).toLowerCase();
const daysRemainingFor = (data = {}) => {
  const days = Number(data.withdrawalPeriod ?? data.withdrawalDays ?? data.amuWithdrawalDays ?? 0);
  if (!Number.isFinite(days) || days <= 0) return 0;
  const startRaw = data.prescriptionDate || data.lastDoseDate || data.startedAt || data.date || data.createdAt;
  const start = startRaw ? new Date(startRaw) : null;
  if (!start || Number.isNaN(start.getTime())) return days;
  const elapsed = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
  return Math.max(0, days - elapsed);
};

const directory = async (req, res, next) => {
  try {
    const farmers = await User.find({ role: { $in: FARMER_ROLES }, status: 'active' })
      .select('_id fullName mobile profile')
      .sort({ fullName: 1 })
      .lean();
    const farmerIds = farmers.map((x) => x._id);
    const [farms, animals, roleAnimals, mrlRecords] = await Promise.all([
      Farm.find({ owner: { $in: farmerIds }, status: 'active' }).lean(),
      Animal.find({ owner: { $in: farmerIds }, status: 'active' }).select('owner farm species').lean(),
      RoleRecord.find({
        owner: { $in: farmerIds },
        collection: { $in: ['animals', 'livestock'] },
      }).lean(),
      RoleRecord.find({
        owner: { $in: farmerIds },
        $or: [
          { collection: 'mrl_records' },
          { 'data.model': 'MRL ML Model' },
          { 'data.withdrawalPeriod': { $exists: true } },
          { 'data.withdrawalDays': { $exists: true } },
          { 'data.amuWithdrawalDays': { $exists: true } },
        ],
      }).sort({ createdAt: -1 }).lean(),
    ]);

    const farmByOwner = new Map();
    farms.forEach((farm) => {
      const key = String(farm.owner);
      if (!farmByOwner.has(key)) farmByOwner.set(key, []);
      farmByOwner.get(key).push(farm);
    });
    const animalsByOwner = new Map();
    animals.forEach((animal) => {
      const key = String(animal.owner);
      if (!animalsByOwner.has(key)) animalsByOwner.set(key, []);
      animalsByOwner.get(key).push(animal);
    });
    (roleAnimals || []).forEach((record) => {
      const key = String(record.owner);
      if (!animalsByOwner.has(key)) animalsByOwner.set(key, []);
      const species = record.data?.species || record.data?.category || record.data?.animalType;
      if (species) {
        animalsByOwner.get(key).push({ species });
      }
    });
    const mrlByOwner = new Map();
    mrlRecords.forEach((record) => {
      const key = String(record.owner);
      if (!mrlByOwner.has(key)) mrlByOwner.set(key, []);
      mrlByOwner.get(key).push(record.data || {});
    });

    const items = farmers.map((farmer) => {
      const ownerId = String(farmer._id);
      const ownFarms = farmByOwner.get(ownerId) || [];
      const ownAnimals = animalsByOwner.get(ownerId) || [];
      const safety = mrlByOwner.get(ownerId) || [];
      const farm = ownFarms[0] || {};
      const species = ownAnimals.map((x) => lower(x.species));
      const products = new Set();
      if (species.some((s) => ['cattle', 'cow', 'buffalo', 'goat', 'sheep'].includes(s))) products.add('Milk');
      if (species.some((s) => ['poultry', 'chicken', 'hen', 'duck'].includes(s))) products.add('Eggs');
      safety.forEach((d) => { const product = clean(d.productType || d.tissue); if (product) products.add(product); });

      const active = safety.filter((d) => {
        const remaining = daysRemainingFor(d);
        const status = lower(d.status || d.collectionStatus || d.safetyStatus);
        return remaining > 0 || status.includes('unsafe') || status.includes('not safe') || status.includes('do not collect') || status.includes('non-compliant');
      });
      const restriction = active[0] || null;
      const remaining = restriction ? daysRemainingFor(restriction) : 0;
      const base = {
        id: ownerId,
        farmerId: clean(farmer.profile?.farmerId || farmer.profile?.registrationId || ownerId),
        farmerName: farmer.fullName,
        mobileNumber: farmer.mobile || '',
        phone: farmer.mobile || '',
        farmId: farm._id ? String(farm._id) : '',
        farmName: clean(farm.farmName || farmer.profile?.farmName),
        state: clean(farm.state || farmer.profile?.state),
        district: clean(farm.district || farmer.profile?.district),
        village: clean(farm.village || farmer.profile?.village || farmer.profile?.villageArea),
        address: clean(farm.address),
        availableProducts: [...products],
        products: [...products],
        isRestricted: Boolean(restriction),
        restrictionReason: restriction
          ? clean(restriction.reason || `Active veterinary withdrawal period${remaining ? `: ${remaining} day(s) remaining` : ''}.`)
          : '',
        withdrawalDaysRemaining: remaining,
        safetyStatus: restriction ? 'Restricted' : 'No active withdrawal restriction',
        lastVetCheck: safety[0]?.createdAt || '',
      };
      return base;
    });

    return res.json({ success: true, data: { items, count: items.length } });
  } catch (error) { next(error); }
};

module.exports = { directory };
