import { apiFetch } from './apiClient';
import {
  getCachedCollection,
  setCachedCollection,
  persistCollection,
  persistSingle,
  hydrateCollections,
  createRecord,
  refreshCollection
} from './roleDataStore';
const COLLECTIONS = ['purchases', 'farmers', 'quality', 'payments', 'alerts', 'profile_settings'];

// Populated from the authenticated Dealer Directory API during login hydration.
// Kept as a stable exported array for legacy dealer screens that import it.
export const REGISTERED_FARMERS_REGISTRY = [];

const replaceRegistry = (items = []) => {
  REGISTERED_FARMERS_REGISTRY.splice(0, REGISTERED_FARMERS_REGISTRY.length, ...(Array.isArray(items) ? items : []));
  return REGISTERED_FARMERS_REGISTRY;
};

export const hydrateDealerData = async (userId) => {
  const [roleData, directory] = await Promise.all([
    hydrateCollections(userId, COLLECTIONS),
    apiFetch('/dealer/directory').catch((error) => {
      console.warn('[JeevRaksha] Dealer directory unavailable:', error?.message || error);
      return { data: { items: [] } };
    }),
  ]);
  replaceRegistry(directory?.data?.items || []);
  return roleData;
};

const persistOptimistic = (userId, collection, list) => {
  const safe = Array.isArray(list) ? list : [];
  setCachedCollection(userId, collection, safe, { status: 'saving' });
  persistCollection(userId, collection, safe).catch((error) => {
    console.error(`[JeevRaksha] Dealer ${collection} save failed:`, error);
  });
  return safe;
};

const sameFarmer = (record, query) => {
  const q = String(query || '').trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  if (!q) return false;
  return [record.farmerId, record.farmId, record.farmerName]
    .some((v) => String(v || '').trim().toLowerCase() === q || String(v || '').trim().toLowerCase().includes(q))
    || (digits && String(record.mobileNumber || record.phone || '').replace(/\D/g, '').includes(digits));
};

export const dealerDataService = {
  getPurchases: (userId) => getCachedCollection(userId, 'purchases'),
  savePurchases: (userId, list) => persistCollection(userId, 'purchases', list),
  addPurchase: (userId, record) => persistOptimistic(userId, 'purchases', [record, ...getCachedCollection(userId, 'purchases')]),

  getFarmers: (userId) => getCachedCollection(userId, 'farmers'),
  saveFarmers: (userId, list) => persistCollection(userId, 'farmers', list),
  addFarmer: async (userId, farmerObj) => {
    const saved = await createRecord(
      userId,
      'farmers',
      farmerObj
    );

    return [
      saved,
      ...getCachedCollection(userId, 'farmers').filter(
        (x) =>
          x.farmerId !== saved.farmerId &&
          x.farmId !== saved.farmId
      ),
    ];
  },

  searchRegisteredFarmer: (queryStr) => REGISTERED_FARMERS_REGISTRY.find((f) => sameFarmer(f, queryStr)) || null,
  refreshRegisteredFarmers: async () => {
    const response = await apiFetch('/dealer/directory');

    return replaceRegistry(
      response?.data?.items || []
    );
  },
  getQualityRecords: (userId) => getCachedCollection(userId, 'quality'),
  saveQualityRecords: (userId, list) => persistCollection(userId, 'quality', list),
  addQualityRecord: (userId, record) => persistOptimistic(userId, 'quality', [record, ...getCachedCollection(userId, 'quality')]),

  getPayments: (userId) => getCachedCollection(userId, 'payments'),
  savePayments: (userId, list) => persistCollection(userId, 'payments', list),

  getAlerts: (userId) => getCachedCollection(userId, 'alerts'),
  saveAlerts: (userId, list) => persistCollection(userId, 'alerts', list),

  getProfileSettings: (userId) => getCachedCollection(userId, 'profile_settings')[0] || null,
  saveProfileSettings: (userId, data) => persistSingle(userId, 'profile_settings', data),

  validateVeterinaryWithdrawal: (farmerRef, farmRef) => {
    const record = REGISTERED_FARMERS_REGISTRY.find((f) => sameFarmer(f, farmerRef) || sameFarmer(f, farmRef));
    if (!record) return { isRestricted: false, reason: '', verified: false };
    return {
      isRestricted: Boolean(record.isRestricted),
      reason: record.restrictionReason || '',
      verified: true,
      farmerId: record.farmerId,
      farmId: record.farmId,
      daysRemaining: record.withdrawalDaysRemaining || 0,
    };
  },
};
