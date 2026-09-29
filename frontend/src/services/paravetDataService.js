import { apiFetch } from './apiClient';
import {
  getCachedCollection,
  setCachedCollection,
} from './roleDataStore';

const COLLECTIONS = [
  'cases',
  'visits',
  'assessments',
  'samples',
  'vaccinations',
  'mortality',
  'followups',
  'alerts',
  'profile_settings',
];

const set = (userId, collection, items, status = 'updated') =>
  setCachedCollection(userId, collection, Array.isArray(items) ? items : [], { status });

const saveCollection = async (userId, collection, items) => {
  if (!userId) throw new Error('Authentication is required.');
  const safe = Array.isArray(items) ? items : [];
  const response = await apiFetch(`/paraveterinary/records/${collection}`, {
    method: 'PUT',
    body: JSON.stringify({ items: safe }),
  });
  const saved = response?.data?.items || safe;
  set(userId, collection, saved, 'saved');
  return response;
};

export const hydrateParavetData = async (userId) => {
  if (!userId) return {};
  const response = await apiFetch('/paraveterinary/hydrate');
  const payload = response?.data || {};
  const data = payload.data || {};
  Object.entries(data).forEach(([collection, items]) => set(userId, collection, items, 'hydrated'));
  set(userId, 'farmers', payload.farmers || [], 'hydrated');
  set(userId, 'animals', payload.animals || [], 'hydrated');
  set(userId, 'farms', payload.farms || [], 'hydrated');
  set(userId, 'farmer_health_records', payload.farmerHealthRecords || [], 'hydrated');
  set(userId, 'farmer_vaccinations', payload.farmerVaccinations || [], 'hydrated');
  set(userId, 'farmer_mortality_reports', payload.farmerMortalityReports || [], 'hydrated');
  return payload;
};

export const paravetDataService = {
  getCases: (userId) => getCachedCollection(userId, 'cases'),
  saveCases: (userId, list) => saveCollection(userId, 'cases', list),
  addCase: async (userId, record) => saveCollection(userId, 'cases', [record, ...getCachedCollection(userId, 'cases')]),

  getVisits: (userId) => getCachedCollection(userId, 'visits'),
  saveVisits: (userId, list) => saveCollection(userId, 'visits', list),

  getAssessments: (userId) => getCachedCollection(userId, 'assessments'),
  saveAssessments: (userId, list) => saveCollection(userId, 'assessments', list),

  getSamples: (userId) => getCachedCollection(userId, 'samples'),
  saveSamples: (userId, list) => saveCollection(userId, 'samples', list),

  getVaccinations: (userId) => getCachedCollection(userId, 'vaccinations'),
  saveVaccinations: (userId, list) => saveCollection(userId, 'vaccinations', list),

  getMortalityReports: (userId) => getCachedCollection(userId, 'mortality'),
  saveMortalityReports: (userId, list) => saveCollection(userId, 'mortality', list),

  getFollowups: (userId) => getCachedCollection(userId, 'followups'),
  saveFollowups: (userId, list) => saveCollection(userId, 'followups', list),

  getAlerts: (userId) => getCachedCollection(userId, 'alerts'),
  refreshAlerts: async (userId) => {
    const response = await apiFetch('/notifications');
    const items = response?.data?.items || [];
    set(userId, 'alerts', items, 'hydrated');
    return items;
  },
  markAlertRead: async (userId, alertId) => {
    await apiFetch(`/notifications/${encodeURIComponent(alertId)}/read`, { method: 'PATCH' });
    return paravetDataService.refreshAlerts(userId);
  },
  markAllAlertsRead: async (userId) => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    return paravetDataService.refreshAlerts(userId);
  },
  saveAlerts: (userId, list) => saveCollection(userId, 'alerts', list),

  getProfileSettings: (userId) => getCachedCollection(userId, 'profile_settings')[0] || null,
  saveProfileSettings: async (userId, data) => {
    if (!userId) throw new Error('Authentication is required.');
    const response = await apiFetch('/paraveterinary/profile', {
      method: 'PUT',
      body: JSON.stringify(data || {}),
    });
    const item = response?.data?.item || data || {};
    set(userId, 'profile_settings', [item], 'saved');
    return item;
  },

  getAssignedFarmers: (userId) => getCachedCollection(userId, 'farmers'),
  getAssignedAnimals: (userId) => getCachedCollection(userId, 'animals'),
  getAssignedFarms: (userId) => getCachedCollection(userId, 'farms'),
  getFarmerHealthRecords: (userId) => getCachedCollection(userId, 'farmer_health_records'),
  getFarmerVaccinations: (userId) => getCachedCollection(userId, 'farmer_vaccinations'),
  getFarmerMortalityReports: (userId) => getCachedCollection(userId, 'farmer_mortality_reports'),

  assignFarmer: async (farmerId) => apiFetch(`/paraveterinary/farmers/${farmerId}/assign`, { method: 'PUT' }),
  acceptCase: async (caseId) => apiFetch(`/paraveterinary/cases/${encodeURIComponent(caseId)}/accept`, { method: 'PUT' }),
  unassignFarmer: async (farmerId) => apiFetch(`/paraveterinary/farmers/${farmerId}/assign`, { method: 'DELETE' }),
  getFarmerAnimals: async (farmerId) => {
    const response = await apiFetch(`/paraveterinary/farmers/${farmerId}/animals`);
    return response?.data?.items || [];
  },

  refresh: (userId) => hydrateParavetData(userId),
};
