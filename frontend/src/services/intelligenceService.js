import { apiFetch } from './apiClient';

const data = async (path, options) => {
  const response = await apiFetch(path, options);
  return response?.data || {};
};

export const intelligenceService = {
  cases: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '' && v !== 'All') q.set(k, v); });
    return data(`/v2/cases${q.toString() ? `?${q}` : ''}`);
  },
  case: (caseId) => data(`/v2/cases/${encodeURIComponent(caseId)}`),
  transitionCase: (caseId, status, reason = '', metadata = {}) => data(`/v2/cases/${encodeURIComponent(caseId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reason, metadata }),
  }),
  assignCase: (caseId, payload = {}) => data(`/v2/cases/${encodeURIComponent(caseId)}/assign`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }),
  verifyCase: (caseId, payload = {}) => data(`/v2/cases/${encodeURIComponent(caseId)}/verify`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  caseRisk: (caseId) => data(`/v2/risk/case/${encodeURIComponent(caseId)}`),
  caseFingerprint: (caseId, animalId = '') => data(`/v2/cases/${encodeURIComponent(caseId)}/fingerprint${animalId ? `?animalId=${encodeURIComponent(animalId)}` : ''}`),
  animalFingerprint: (animalId) => data(`/v2/animals/${encodeURIComponent(animalId)}/fingerprint`),
  activeTelemetrySession: (animalId) => data(`/v2/telemetry/sessions/active/${encodeURIComponent(animalId)}`),
  startTelemetrySession: (payload = {}) => data('/v2/telemetry/sessions/start', { method: 'POST', body: JSON.stringify(payload) }),
  stopTelemetrySession: (sessionId) => data(`/v2/telemetry/sessions/${encodeURIComponent(sessionId)}/stop`, { method: 'POST', body: JSON.stringify({}) }),
  clearTelemetryData: (animalId) => data(`/v2/telemetry/${encodeURIComponent(animalId)}`, { method: 'DELETE', body: JSON.stringify({}) }),
  geoJson: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/gis/geojson${q.toString() ? `?${q}` : ''}`);
  },
  clusters: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/clusters${q.toString() ? `?${q}` : ''}`);
  },
  samples: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/samples${q.toString() ? `?${q}` : ''}`);
  },
  createSample: (caseId, payload = {}) => data(`/v2/cases/${encodeURIComponent(caseId)}/samples`, { method: 'POST', body: JSON.stringify(payload) }),
  sampleCustody: (sampleId, payload = {}) => data(`/v2/samples/${encodeURIComponent(sampleId)}/custody`, { method: 'PATCH', body: JSON.stringify(payload) }),
  submitLabResult: (sampleId, payload = {}) => data(`/v2/samples/${encodeURIComponent(sampleId)}/results`, { method: 'POST', body: JSON.stringify(payload) }),
  labResults: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/lab-results${q.toString() ? `?${q}` : ''}`);
  },
  createTreatment: (caseId, payload = {}) => data(`/v2/cases/${encodeURIComponent(caseId)}/treatments`, { method: 'POST', body: JSON.stringify(payload) }),
  caseTreatments: (caseId, params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/cases/${encodeURIComponent(caseId)}/treatments${q.toString() ? `?${q}` : ''}`);
  },
  treatments: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/treatments${q.toString() ? `?${q}` : ''}`);
  },
  alerts: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/alerts${q.toString() ? `?${q}` : ''}`);
  },
  followUps: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') q.set(k, v); });
    return data(`/v2/followups${q.toString() ? `?${q}` : ''}`);
  },
  createFollowUp: (caseId, payload = {}) => data(`/v2/cases/${encodeURIComponent(caseId)}/followups`, { method: 'POST', body: JSON.stringify(payload) }),
  updateFollowUp: (followUpId, payload = {}) => data(`/v2/followups/${encodeURIComponent(followUpId)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  platformHealth: () => data('/v2/system/platform-health'),
  integrationStatus: () => data('/v2/status/public'),
};

export default intelligenceService;
