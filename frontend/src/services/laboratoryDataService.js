import { apiFetch } from './apiClient';
import { getCachedCollection, setCachedCollection } from './roleDataStore';

const COLLECTIONS = ['samples', 'tests', 'results', 'alerts', 'profile'];
const CANONICAL_COLLECTIONS = new Set(['samples', 'tests', 'results']);

const set = (userId, collection, items, status = 'updated') =>
  setCachedCollection(userId, collection, Array.isArray(items) ? items : [], { status });

const sampleStatusLabel = (status) => ({
  REQUESTED: 'Requested',
  COLLECTED: 'Collected',
  IN_TRANSIT: 'In Transit',
  RECEIVED: 'Received',
  PROCESSING: 'Under Testing',
  REPORTED: 'Reported',
  REJECTED: 'Rejected',
}[String(status || '').toUpperCase()] || status || '—');

const resultLabel = (outcome) => ({
  POSITIVE: 'Positive',
  NEGATIVE: 'Negative',
  INCONCLUSIVE: 'Inconclusive',
  PENDING: 'Pending',
}[String(outcome || '').toUpperCase()] || outcome || '—');

const normalizeCanonicalSample = (sample = {}) => ({
  ...sample,
  id: sample.sampleId || sample.id,
  sampleId: sample.sampleId || sample.id,
  statusCode: String(sample.status || '').toUpperCase(),
  status: sampleStatusLabel(sample.status),
  animalType: sample.animalType || sample.species || '',
  location: sample.location || sample.village || sample.district || '',
  testingStartedAt: sample.testingStartedAt || sample.custodyEvents?.find((event) =>
    ['START_TESTING', 'TESTING', 'PROCESS', 'PROCESSING', 'TESTING_UPDATED'].includes(String(event.action || '').toUpperCase()))?.timestamp,
  reportedAt: sample.reportedAt || sample.custodyEvents?.find((event) => String(event.action || '').toUpperCase() === 'RESULT_PUBLISHED')?.timestamp,
});

const normalizeCanonicalResult = (result = {}) => ({
  ...result,
  id: result.labResultId || result.resultId || result.id,
  resultId: result.labResultId || result.resultId || result.id,
  labReportId: result.labResultId || result.labReportId || result.id,
  outcomeCode: String(result.outcome || '').toUpperCase(),
  result: resultLabel(result.outcome || result.result),
  status: String(result.outcome || '').toUpperCase() === 'PENDING' ? 'Pending' : 'Reported',
  verificationStatus: String(result.outcome || '').toUpperCase() === 'PENDING' ? 'Pending' : 'Published',
  testType: result.testName || result.testType || '',
  animal: result.animal || `${result.animalId ? `Animal ${result.animalId}` : 'Animal'}`,
  testedOn: result.testedAt || result.testedOn,
  remarks: result.notes || result.remarks || result.findings || '',
});

const saveCollection = async (userId, collection, items) => {
  if (!userId) throw new Error('Authentication is required.');
  if (CANONICAL_COLLECTIONS.has(collection)) {
    throw new Error('This laboratory workflow is server-managed. Use the sample custody/result actions instead of replacing local arrays.');
  }
  const safe = Array.isArray(items) ? items : [];
  set(userId, collection, safe, 'saving');
  try {
    const response = await apiFetch(`/laboratory/records/${collection}`, {
      method: 'PUT',
      body: JSON.stringify({ items: safe }),
    });
    const saved = response?.data?.items || safe;
    set(userId, collection, saved, 'saved');
    return saved;
  } catch (error) {
    set(userId, collection, safe, 'save-failed');
    throw error;
  }
};

export const hydrateLaboratoryData = async (userId) => {
  if (!userId) return {};

  const [legacy, samplesResponse, resultsResponse, notificationsResponse] = await Promise.all([
    apiFetch('/laboratory/hydrate'),
    apiFetch('/v2/samples?limit=100'),
    apiFetch('/v2/lab-results?limit=100'),
    apiFetch('/notifications?limit=100'),
  ]);

  const legacyData = legacy?.data?.data || {};
  const samples = (samplesResponse?.data?.items || []).map(normalizeCanonicalSample);
  const results = (resultsResponse?.data?.items || []).map(normalizeCanonicalResult);
  const alerts = notificationsResponse?.data?.items || [];
  const tests = samples
    .filter((sample) => ['Under Testing', 'Reported'].includes(sample.status))
    .map((sample) => ({
      id: `${sample.id}-TEST`,
      sampleId: sample.id,
      status: sample.status,
      startedAt: sample.testingStartedAt || null,
      reportedAt: sample.reportedAt || null,
    }));

  const data = {
    ...legacyData,
    samples,
    tests,
    results,
    alerts,
    profile: Array.isArray(legacyData.profile) ? legacyData.profile : [],
  };
  COLLECTIONS.forEach((collection) => set(userId, collection, data[collection] || [], 'hydrated'));
  return data;
};

export const getLabData = (userId) => ({
  samples: getCachedCollection(userId, 'samples'),
  tests: getCachedCollection(userId, 'tests'),
  results: getCachedCollection(userId, 'results'),
  alerts: getCachedCollection(userId, 'alerts'),
  profile: getCachedCollection(userId, 'profile')[0] || {},
});

// Kept only for non-clinical compatibility data. Canonical samples/results are
// intentionally read-only through this generic API to prevent split-brain data.
export const saveLabData = (userId, data) => {
  if (!userId) return { samples: [], tests: [], results: [], alerts: [], profile: {} };
  const alerts = Array.isArray(data.alerts) ? data.alerts : getCachedCollection(userId, 'alerts');
  set(userId, 'alerts', alerts, 'saving');
  saveCollection(userId, 'alerts', alerts).catch((error) => console.error('[JeevRaksha] Laboratory alert compatibility save failed:', error));
  return getLabData(userId);
};

export const updateLabData = (userId, updater) => {
  const current = getLabData(userId);
  const next = updater(current) || current;
  return saveLabData(userId, next);
};

export const saveLaboratoryCollection = async (userId, collection, items) => {
  if (!COLLECTIONS.includes(collection) || collection === 'profile') throw new Error('Unsupported laboratory collection.');
  const saved = await saveCollection(userId, collection, items);
  const hydrated = await hydrateLaboratoryData(userId);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jeevraksha:laboratory-sync', { detail: { userId } }));
  }
  return { saved, data: hydrated };
};

export const saveLaboratoryProfileRemote = async (userId, payload) => {
  if (!userId) throw new Error('Authentication is required.');
  const response = await apiFetch('/laboratory/profile', {
    method: 'PUT',
    body: JSON.stringify(payload || {}),
  });
  const item = response?.data?.item || payload || {};
  set(userId, 'profile', [item], 'saved');
  return item;
};

export const refreshLaboratoryAlerts = async (userId) => {
  if (!userId) return [];
  const response = await apiFetch('/notifications?limit=100');
  const items = response?.data?.items || [];
  set(userId, 'alerts', items, 'hydrated');
  return items;
};

export const markLaboratoryAlertRead = async (userId, alertId) => {
  await apiFetch(`/notifications/${encodeURIComponent(alertId)}/read`, { method: 'PATCH' });
  return refreshLaboratoryAlerts(userId);
};

export const markAllLaboratoryAlertsRead = async (userId) => {
  await apiFetch('/notifications/read-all', { method: 'PATCH' });
  return refreshLaboratoryAlerts(userId);
};

export const resetLabDemoData = () => ({
  samples: [], tests: [], results: [], alerts: [], profile: {},
});
