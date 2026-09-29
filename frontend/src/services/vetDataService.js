import {
  getCachedCollection,
  persistCollection,
  persistSingle,
  setCachedCollection,
} from './roleDataStore';
import { apiFetch } from './apiClient';

const COLLECTIONS = [
  'cases',
  'animals',
  'diagnoses',
  'lab_samples',
  'vaccinations',
  'mortality',
  'surveillance',
  'alerts',
  'followups',
  'advisories',
  'profile_settings',
];

// ============================================================
// VETERINARIAN DATA HYDRATION
// ============================================================
// The veterinarian workspace must not hydrate from the generic
// owner-only /api/data/hydrate endpoint because clinical cases,
// farmer livestock, mortality and alerts belong to the relevant
// farmer records. The dedicated veterinarian endpoint performs
// the authorized cross-role query on the backend and returns only
// records relevant to the authenticated veterinarian.
// ============================================================

export const hydrateVetData = async (userId) => {
  if (!userId) return {};

  const response = await apiFetch('/veterinarian/hydrate');
  const data = response?.data?.data || {};

  Object.entries(data).forEach(([collection, items]) => {
    setCachedCollection(
      userId,
      collection,
      Array.isArray(items) ? items : [],
      { silent: true }
    );
  });

  return data;
};

const get = (userId, collection) =>
  getCachedCollection(userId, collection);

const mirrorToFarmerHealthHistory = async (collection, items) => {
  const safe = Array.isArray(items) ? items : [];
  const linked = safe.filter((item) => item && (item.farmerId || item.ownerId || item._sourceOwnerId));
  if (!linked.length) return;

  try {
    await apiFetch('/veterinarian/clinical-records/mirror', {
      method: 'PUT',
      body: JSON.stringify({ collection, items: linked }),
    });
  } catch (error) {
    // The veterinarian's own record has already been persisted. Surface the
    // mirror failure without breaking the current page UI.
    console.error(`[JeevRaksha] Farmer health-history mirror failed for ${collection}:`, error);
  }
};

// ============================================================
// CLINICAL CASES
// ============================================================
// Cases are special: farmer health reports are the canonical
// source. The backend synchronizes veterinarian assessment/status
// changes back to that original health report instead of creating
// a disconnected duplicate case.
// ============================================================

const syncCases = (userId, items) => {
  if (!userId) return Promise.reject(new Error('Authentication is required.'));

  return apiFetch('/veterinarian/cases/sync', {
    method: 'PUT',
    body: JSON.stringify({ items: Array.isArray(items) ? items : [] }),
  });
};

export const vetDataService = {
  getCases: (userId) => get(userId, 'cases'),

  saveCases: (userId, list) => {
    const safe = Array.isArray(list) ? list : [];
    setCachedCollection(userId, 'cases', safe, { status: 'saving' });
    syncCases(userId, safe)
      .then(() => {
        setCachedCollection(userId, 'cases', safe, { status: 'saved' });
      })
      .catch((error) => {
        console.error('[JeevRaksha] Veterinarian case sync failed:', error);
        setCachedCollection(userId, 'cases', safe, { status: 'save-failed' });
      });
    return safe;
  },

  addCase: (userId, record) => {
    const current = get(userId, 'cases');
    const next = [record, ...current];
    setCachedCollection(userId, 'cases', next, { status: 'saving' });
    syncCases(userId, next)
      .then(() => setCachedCollection(userId, 'cases', next, { status: 'saved' }))
      .catch((error) => {
        console.error('[JeevRaksha] New veterinarian case save failed:', error);
        setCachedCollection(userId, 'cases', next, { status: 'save-failed' });
      });
    return next;
  },

  // ==========================================================
  // REAL FARMER LIVESTOCK VISIBLE TO THE VETERINARIAN
  // ==========================================================

  getAnimals: (userId) => get(userId, 'animals'),
  saveAnimals: (userId, list) => persistCollection(userId, 'animals', list),

  // ==========================================================
  // VETERINARIAN-OWNED CLINICAL RECORDS
  // ==========================================================

  getDiagnoses: (userId) => get(userId, 'diagnoses'),
  saveDiagnoses: async (userId, list) => {
    const response = await persistCollection(userId, 'diagnoses', list);
    await mirrorToFarmerHealthHistory('diagnoses', list);
    return response;
  },

  getLabSamples: (userId) => get(userId, 'lab_samples'),
  saveLabSamples: async (userId, list) => {
    const response = await persistCollection(userId, 'lab_samples', list);
    await mirrorToFarmerHealthHistory('lab_samples', list);
    return response;
  },

  getVaccinations: (userId) => get(userId, 'vaccinations'),
  saveVaccinations: async (userId, list) => {
    const response = await persistCollection(userId, 'vaccinations', list);
    await mirrorToFarmerHealthHistory('vaccinations', list);
    return response;
  },

  getMortality: (userId) => get(userId, 'mortality'),
  saveMortality: async (userId, list) => {
    const response = await persistCollection(userId, 'mortality', list);
    await mirrorToFarmerHealthHistory('mortality', list);
    return response;
  },

  getSurveillance: (userId) => get(userId, 'surveillance'),
  saveSurveillance: async (userId, list) => {
    const response = await persistCollection(userId, 'surveillance', list);
    await mirrorToFarmerHealthHistory('surveillance', list);
    return response;
  },

  getAlerts: (userId) => get(userId, 'alerts'),
  refreshAlerts: async (userId) => {
    const response = await apiFetch('/notifications');
    const items = response?.data?.items || [];
    setCachedCollection(userId, 'alerts', items, { status: 'hydrated' });
    return items;
  },
  markAlertRead: async (userId, alertId) => {
    await apiFetch(`/notifications/${encodeURIComponent(alertId)}/read`, { method: 'PATCH' });
    return vetDataService.refreshAlerts(userId);
  },
  markAllAlertsRead: async (userId) => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    return vetDataService.refreshAlerts(userId);
  },
  saveAlerts: (userId, list) => persistCollection(userId, 'alerts', list),

  getFollowups: (userId) => get(userId, 'followups'),
  saveFollowups: async (userId, list) => {
    const response = await persistCollection(userId, 'followups', list);
    await mirrorToFarmerHealthHistory('followups', list);
    return response;
  },

  getAdvisories: (userId) => get(userId, 'advisories'),
  saveAdvisories: async (userId, list) => {
    const response = await persistCollection(userId, 'advisories', list);
    await mirrorToFarmerHealthHistory('advisories', list);
    return response;
  },

  // ==========================================================
  // REAL USER PROFILE
  // ==========================================================

  getProfileSettings: (userId) =>
    get(userId, 'profile_settings')[0] || null,

  saveProfileSettings: async (userId, data) => {
    if (!userId) throw new Error('Authentication is required.');

    const response = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data || {}),
    });

    const savedUser = response?.data?.user || {};
    const savedProfile = {
      ...(data || {}),
      ...savedUser,
      ...(savedUser.profile || {}),
      fullName: savedUser.fullName || data?.fullName || '',
      email: savedUser.email || data?.email || '',
      mobile: savedUser.mobile || data?.mobile || '',
    };

    setCachedCollection(userId, 'profile_settings', [savedProfile], {
      status: 'saved',
    });

    return savedProfile;
  },

  getAnimalHistory: async (animalId) => {
    if (!animalId) return null;
    const response = await apiFetch(`/animals/${encodeURIComponent(animalId)}/history`);
    return response?.data || null;
  },

  getParaveterinaryOptions: async (caseId) => {
    if (!caseId) return { items: [] };
    const response = await apiFetch(`/veterinarian/cases/${encodeURIComponent(caseId)}/paraveterinary-options`);
    return response?.data || { items: [] };
  },

  getLaboratoryOptions: async (caseId) => {
    if (!caseId) return { items: [] };
    const response = await apiFetch(`/veterinarian/cases/${encodeURIComponent(caseId)}/laboratory-options`);
    return response?.data || { items: [] };
  },

  assignCaseToParavet: async (caseId, payload) => {
    if (!caseId) throw new Error('Case ID is required.');
    return apiFetch(`/veterinarian/cases/${encodeURIComponent(caseId)}/assign-paraveterinary`, {
      method: 'PUT',
      body: JSON.stringify(payload || {}),
    });
  },
};

export { COLLECTIONS };
