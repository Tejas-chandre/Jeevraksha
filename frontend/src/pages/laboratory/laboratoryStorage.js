import {
  getLabData as getRemoteLabData,
  saveLabData as saveRemoteLabData,
  updateLabData as updateRemoteLabData,
  hydrateLaboratoryData,
  saveLaboratoryCollection,
  markLaboratoryAlertRead,
  markAllLaboratoryAlertsRead,
} from '../../services/laboratoryDataService';

let activeUserId = null;
const emptyData = { samples: [], tests: [], results: [], alerts: [] };

export const setLaboratoryUser = (userId) => { activeUserId = userId || null; };

export const getLabData = () => {
  const data = getRemoteLabData(activeUserId) || {};
  return {
    ...emptyData,
    ...data,
    samples: Array.isArray(data.samples) ? data.samples : [],
    tests: Array.isArray(data.tests) ? data.tests : [],
    results: Array.isArray(data.results) ? data.results : [],
    alerts: Array.isArray(data.alerts) ? data.alerts : [],
  };
};

const dispatchSync = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jeevraksha:laboratory-sync', { detail: { userId: activeUserId } }));
  }
};

export const refreshLabData = async () => {
  if (!activeUserId) return getLabData();
  await hydrateLaboratoryData(activeUserId);
  dispatchSync();
  return getLabData();
};

export const saveLabCollection = async (collection, items) => {
  if (!activeUserId) throw new Error('Authentication is required.');
  await saveLaboratoryCollection(activeUserId, collection, items);
  dispatchSync();
  return getLabData();
};

export const markLabAlertRead = async (alertId) => {
  if (!activeUserId) throw new Error('Authentication is required.');
  await markLaboratoryAlertRead(activeUserId, alertId);
  dispatchSync();
  return getLabData();
};

export const markAllLabAlertsRead = async () => {
  if (!activeUserId) throw new Error('Authentication is required.');
  await markAllLaboratoryAlertsRead(activeUserId);
  dispatchSync();
  return getLabData();
};

// Compatibility wrappers retained for older non-critical views. New writes should use
// saveLabCollection so the backend response is awaited and MongoDB remains authoritative.
export const saveLabData = (data) => saveRemoteLabData(activeUserId, data);
export const updateLabData = (updater) => {
  const next = updateRemoteLabData(activeUserId, (current) => updater({ ...emptyData, ...(current || {}) }));
  dispatchSync();
  return next || getLabData();
};
