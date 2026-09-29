import { apiFetch } from './api';
import { ROLES, normalizeRole } from '../config/roles';

const items = (r) => {
  if (!r) return [];
  const d = r.data || r;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d.items)) return d.items;
  if (Array.isArray(d.points)) return d.points;
  if (Array.isArray(d.districts)) return d.districts;
  if (Array.isArray(d.users)) return d.users;
  if (Array.isArray(d.roles)) return d.roles;
  if (Array.isArray(d.services)) return d.services;
  if (Array.isArray(d.logs)) return d.logs;
  if (Array.isArray(d.samples)) return d.samples;
  if (Array.isArray(d.events)) return d.events;
  if (Array.isArray(d.visits)) return d.visits;
  if (Array.isArray(d.programs)) return d.programs;
  if (Array.isArray(d.treatments)) return d.treatments;
  if (Array.isArray(d.reports)) return d.reports;
  if (Array.isArray(d.advisories)) return d.advisories;
  if (d.metrics) return [d.metrics];
  if (typeof d === 'object') return [d];
  return [];
};
const unwrap = (r) => r?.data?.data ?? r?.data ?? {};

const safe = async (endpoint, fallback = []) => {
  try { return items(await apiFetch(endpoint)); } catch (_) { return fallback; }
};

const farmerBundle = async () => {
  const [livestock, farmRecords, health_records, health_reports, vaccinations, assistance_requests, mortality_reports, alerts, lab_results, cases] = await Promise.all([
    safe('/data/livestock'),
    safe('/data/farm'),
    safe('/data/health_records'),
    safe('/data/health_reports'),
    safe('/vaccinations'),
    safe('/veterinary-assistance'),
    safe('/mortality/reports'),
    safe('/notifications'),
    safe('/v2/lab-results?limit=100'),
    safe('/v2/cases?limit=100'),
  ]);
  let amu_mrl = [];
  try { const history = await apiFetch('/ml/amu/history'); amu_mrl = Array.isArray(history?.records) ? history.records : (history?.data?.records || []); } catch (_) { }
  let farms = farmRecords;
  try {
    const r = await apiFetch('/farms');
    farms = r?.data?.farms || r?.data?.items || farmRecords;
  } catch (_) { }
  return { livestock, farm: farms, health_records, health_reports, cases, vaccinations, assistance_requests, mortality_reports, alerts, lab_results, amu_mrl };
};

const dealerBundle = async () => {
  const [purchases, connectedFarmers, quality, alerts, notifications, directory, mrlProcurement] = await Promise.all([
    safe('/data/purchases'),
    safe('/data/farmers'),
    safe('/data/quality'),
    safe('/data/alerts'),
    safe('/notifications'),
    apiFetch('/dealer/directory').then((r) => r?.data?.items || []).catch(() => []),
    apiFetch('/ml/dealer/mrl-procurement').then((r) => r?.records || r?.data?.records || []).catch(() => []),
  ]);
  return {
    purchases,
    farmers: connectedFarmers,
    connectedFarmers,
    quality,
    alerts,
    notifications,
    directory,
    mrlProcurement,
  };
};

const govBundle = async () => {
  const [overview, districts, surveillance, risk_map, vaccinations, treatments, laboratory, field_operations, mortality, advisories, reports, data_quality] = await Promise.all([
    safe('/government/overview'),
    safe('/government/districts'),
    safe('/government/surveillance'),
    safe('/government/risk-map'),
    safe('/government/vaccinations'),
    safe('/government/treatments'),
    safe('/government/laboratory'),
    safe('/government/field-operations'),
    safe('/government/mortality'),
    safe('/government/advisories'),
    safe('/government/reports'),
    safe('/government/data-quality'),
  ]);
  return { overview, districts, surveillance, risk_map, vaccinations, treatments, laboratory, field_operations, mortality, advisories, reports, data_quality };
};

const systemBundle = async () => {
  const [overview, users, roles, monitoring, audit_logs, settings] = await Promise.all([
    safe('/system/overview'),
    safe('/system/users?limit=100'),
    safe('/system/roles'),
    safe('/system/monitoring'),
    safe('/system/audit-logs'),
    safe('/system/settings'),
  ]);
  return { overview, users, roles, monitoring, audit_logs, settings };
};

export const loadRoleBundle = async (roleInput) => {
  const role = normalizeRole(roleInput);
  if (role === ROLES.FARMER) return farmerBundle();
  if (role === ROLES.DEALER) return dealerBundle();
  if (role === ROLES.GOV) return govBundle();
  if (role === ROLES.SYSTEM) return systemBundle();
  if (role === ROLES.VET) {
    const [r, samples, treatments, labResults, cases] = await Promise.all([
      apiFetch('/veterinarian/hydrate'),
      apiFetch('/v2/samples?limit=100'),
      apiFetch('/v2/treatments?limit=100'),
      apiFetch('/v2/lab-results?limit=100'),
      apiFetch('/v2/cases?limit=100'),
    ]);
    return { ...(r?.data?.data || {}), lab_samples: samples?.data?.items || [], treatments: treatments?.data?.items || [], lab_results: labResults?.data?.items || [], cases: cases?.data?.items || r?.data?.data?.cases || [] };
  }
  if (role === ROLES.PARA) {
    const [r, samples] = await Promise.all([
      apiFetch('/paraveterinary/hydrate'),
      apiFetch('/v2/samples?limit=100'),
    ]);
    const p = r?.data || {};
    return { ...(p.data || {}), farmers: p.farmers || [], animals: p.animals || [], farms: p.farms || [], farmer_health_records: p.farmerHealthRecords || [], samples: samples?.data?.items || p.data?.samples || [] };
  }
  if (role === ROLES.LAB) {
    const [legacy, s, lr, n] = await Promise.all([
      apiFetch('/laboratory/hydrate'), apiFetch('/v2/samples?limit=100'), apiFetch('/v2/lab-results?limit=100'), apiFetch('/notifications?limit=100'),
    ]);
    const samples = s?.data?.items || [];
    return { ...(legacy?.data?.data || {}), samples, tests: samples.filter((x) => ['PROCESSING', 'REPORTED'].includes(String(x.status || '').toUpperCase())), results: lr?.data?.items || [], alerts: n?.data?.items || [] };
  }
  return {};
};


export const uploadEvidence = async (assets = [], { caseId = '', animalIds = [] } = {}) => {
  if (!assets?.length) return [];
  const { API_BASE_URL, getAccessToken } = await import('./api');

  const form = new FormData();
  assets.slice(0, 5).forEach((asset, index) => {
    if (!asset?.uri) return;
    const name = asset.fileName || `jeevraksha-evidence-${Date.now()}-${index}.jpg`;
    const type = asset.mimeType || (name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
    // React Native native FormData file part — XHR handles { uri, name, type } natively.
    // Do NOT use Expo's winter fetch here; it throws on this format.
    form.append('files', { uri: asset.uri, name, type });
  });
  if (caseId) form.append('caseId', caseId);
  if (animalIds?.length) form.append('animalIds', animalIds.join(','));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/evidence/upload`);

    const token = getAccessToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    // Do NOT set Content-Type manually — XHR sets it with the correct boundary automatically.

    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && body?.success !== false) {
          resolve(body?.data?.items || []);
        } else {
          reject(new Error(body?.error?.message || body?.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status}): ${xhr.responseText?.slice(0, 120)}`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during evidence upload.'));
    xhr.ontimeout = () => reject(new Error('Evidence upload timed out.'));
    xhr.timeout = 60000;
    xhr.send(form);
  });
};

export const submitFarmerHealthReport = async (payload) => (await apiFetch('/health/reports', { method: 'POST', body: JSON.stringify(payload) }))?.data || {};

export const addLivestock = async (payload) => (await apiFetch('/data/livestock', { method: 'POST', body: JSON.stringify(payload) }))?.data?.item || payload;


export const createFarmerFarm = async (payload) => { const r = await apiFetch('/farms', { method: 'POST', body: JSON.stringify(payload) }); return r?.data?.farm || r?.data?.item || r?.data || {}; };

export const createFarmerVaccination = async (payload) => (await apiFetch('/vaccinations', { method: 'POST', body: JSON.stringify(payload) }))?.data?.item || {};
export const createVeterinaryAssistance = async (payload) => (await apiFetch('/veterinary-assistance', { method: 'POST', body: JSON.stringify(payload) }))?.data?.item || {};
export const submitFarmerMortality = async (payload) => (await apiFetch('/mortality/reports', { method: 'POST', body: JSON.stringify(payload) }))?.data || {};
export const createDealerRecord = async (collection, payload) => (await apiFetch(`/data/${collection}`, { method: 'POST', body: JSON.stringify(payload) }))?.data?.item || payload;
export const createVetRecord = async (collection, payload) => {
  const saved = (await apiFetch(`/data/${collection}`, { method: 'POST', body: JSON.stringify(payload) }))?.data?.item || payload;
  if (['diagnoses', 'lab_samples', 'followups'].includes(collection)) await apiFetch('/veterinarian/clinical-records/mirror', { method: 'PUT', body: JSON.stringify({ collection, items: [saved] }) }).catch(() => null);
  return saved;
};
export const fetchParavetRecords = async (collection) => {
  const r = await apiFetch(`/paraveterinary/records/${encodeURIComponent(collection)}`);
  return Array.isArray(r?.data?.items) ? r.data.items : (Array.isArray(r?.items) ? r.items : []);
};

export const appendParavetRecord = async (collection, payload) => {
  const current = await apiFetch(`/paraveterinary/records/${encodeURIComponent(collection)}`);
  const items = current?.data?.items || [];
  const next = [{ ...payload, id: payload.id || `MOB-${Date.now()}`, createdAt: payload.createdAt || new Date().toISOString() }, ...items];
  return (await apiFetch(`/paraveterinary/records/${encodeURIComponent(collection)}`, { method: 'PUT', body: JSON.stringify({ items: next }) }))?.data?.items || next;
};
export const createDiagnosticSample = async (caseId, payload) => (await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}/samples`, { method: 'POST', body: JSON.stringify(payload) }))?.data || {};
export const updateSampleCustody = async (sampleId, actionOrPayload, notes = '') => {
  const body = typeof actionOrPayload === 'object' ? actionOrPayload : { action: actionOrPayload, notes };
  return (await apiFetch(`/v2/samples/${encodeURIComponent(sampleId)}/custody`, { method: 'PATCH', body: JSON.stringify(body) }))?.data || {};
};
export const publishLabResult = async (sampleId, payload) => (await apiFetch(`/v2/samples/${encodeURIComponent(sampleId)}/results`, { method: 'POST', body: JSON.stringify(payload) }))?.data || {};
export const createTreatment = async (caseId, payload) => (await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}/treatments`, { method: 'POST', body: JSON.stringify(payload) }))?.data || {};

export const listCase = async (caseId) => (await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}`))?.data || {};
export const getAnimalTelemetry = async (animalId, caseId = '') => (await apiFetch(`/v2/telemetry/${encodeURIComponent(animalId)}${caseId ? `?caseId=${encodeURIComponent(caseId)}` : ''}`))?.data || {};
export const getActiveTelemetrySession = async (animalId) => (await apiFetch(`/v2/telemetry/sessions/active/${encodeURIComponent(animalId)}`))?.data || null;
export const startTelemetrySession = async ({ animalId, deviceId, deviceName, transport = 'BLUETOOTH', source = 'SIMULATOR' }) => (await apiFetch('/v2/telemetry/sessions/start', { method: 'POST', body: JSON.stringify({ animalId, deviceId, deviceName, transport, source }) }))?.data || {};
export const stopTelemetrySession = async (sessionId) => (await apiFetch(`/v2/telemetry/sessions/${encodeURIComponent(sessionId)}/stop`, { method: 'POST' }))?.data || {};
export const clearTelemetry = async (animalId) => (await apiFetch(`/v2/telemetry/${encodeURIComponent(animalId)}`, { method: 'DELETE' }))?.data || {};
export const getAnimalHistory = async (animalId) => { const r = await apiFetch(`/animals/${encodeURIComponent(animalId)}/history`); return r?.data?.history || r?.data || {}; };
export const acceptParavetCase = async (caseId, payload = {}) => (await apiFetch(`/paraveterinary/cases/${encodeURIComponent(caseId)}/accept`, { method: 'PUT', body: JSON.stringify(payload) }))?.data || {};
export const markAllAlertsRead = async () => (await apiFetch('/notifications/read-all', { method: 'PATCH' }))?.data || {};
export const getCaseRisk = async (caseId) => {
  const r = await apiFetch(`/v2/risk/case/${encodeURIComponent(caseId)}`);
  return Array.isArray(r?.data) ? r.data : (Array.isArray(r) ? r : []);
};
export const getCaseFingerprint = async (caseId, animalId = '') => {
  const r = await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}/fingerprint${animalId ? `?animalId=${encodeURIComponent(animalId)}` : ''}`);
  return r?.data ?? null;
};

export const transitionCaseStatus = async (caseId, status, reason = '', metadata = {}) =>
  (await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}/status`, { method: 'PATCH', body: JSON.stringify({ status, reason, metadata }) }))?.data || {};

export const assignCase = async (caseIdOrObj, payload = {}) => {
  const cid = typeof caseIdOrObj === 'object' ? caseIdOrObj.caseId : caseIdOrObj;
  const body = typeof caseIdOrObj === 'object' ? caseIdOrObj : payload;
  return (await apiFetch(`/v2/cases/${encodeURIComponent(cid)}/assign`, { method: 'PATCH', body: JSON.stringify(body) }))?.data || {};
};

export const verifyCaseRisk = async (caseId, payload = {}) =>
  (await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}/verify`, { method: 'POST', body: JSON.stringify(payload) }))?.data || {};

export const createAdvisory = async (payload = {}) =>
  (await apiFetch('/v2/alerts', { method: 'POST', body: JSON.stringify(payload) }))?.data || {};


export const evaluateCaseRisk = async (payload) =>
  (await apiFetch('/v2/risk/evaluate', { method: 'POST', body: JSON.stringify(payload) }))?.data || {};

export const createFollowUp = async (caseId, payload) =>
  (await apiFetch(`/v2/cases/${encodeURIComponent(caseId)}/followups`, { method: 'POST', body: JSON.stringify(payload) }))?.data || {};

export const fetchFollowUps = async (params = {}) => {
  const q = new URLSearchParams();
  if (params.caseId) q.append('caseId', params.caseId);
  if (params.status) q.append('status', params.status);
  if (params.limit) q.append('limit', params.limit);
  const query = q.toString() ? `?${q.toString()}` : '';
  const r = await apiFetch(`/v2/followups${query}`);
  return r?.data || { items: [] };
};

export const fetchTreatments = async (params = {}) => {
  const q = new URLSearchParams();
  if (params.limit) q.append('limit', params.limit);
  const query = q.toString() ? `?${q.toString()}` : '';
  const r = await apiFetch(`/v2/treatments${query}`);
  return r?.data || { items: [] };
};

export const fetchSamples = async (params = {}) => {
  const q = new URLSearchParams();
  if (params.caseId) q.append('caseId', params.caseId);
  if (params.status) q.append('status', params.status);
  if (params.limit) q.append('limit', params.limit);
  const query = q.toString() ? `?${q.toString()}` : '';
  const r = await apiFetch(`/v2/samples${query}`);
  return r?.data || { items: [] };
};

export const fetchLabResults = async (params = {}) => {
  const q = new URLSearchParams();
  if (params.caseId) q.append('caseId', params.caseId);
  if (params.sampleId) q.append('sampleId', params.sampleId);
  if (params.limit) q.append('limit', params.limit);
  const query = q.toString() ? `?${q.toString()}` : '';
  const r = await apiFetch(`/v2/lab-results${query}`);
  return r?.data || { items: [] };
};

export const fetchCases = async (params = {}) => {
  const q = new URLSearchParams();
  if (params.status) q.append('status', params.status);
  if (params.priority) q.append('priority', params.priority);
  if (params.limit) q.append('limit', params.limit);
  const query = q.toString() ? `?${q.toString()}` : '';
  const r = await apiFetch(`/v2/cases${query}`);
  return r?.data || { items: [] };
};

export const uploadProfilePhoto = async (asset) => {
  if (!asset?.uri) throw new Error('No image selected.');
  const { API_BASE_URL, getAccessToken } = await import('./api');

  const form = new FormData();
  const name = asset.fileName || `profile-${Date.now()}.jpg`;
  const type = asset.mimeType || (name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
  form.append('photo', { uri: asset.uri, name, type });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/auth/profile/photo`);
    const token = getAccessToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && body?.success !== false) {
          resolve(body?.data || body);
        } else {
          reject(new Error(body?.error?.message || body?.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status}): ${xhr.responseText?.slice(0, 120)}`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during profile photo upload.'));
    xhr.ontimeout = () => reject(new Error('Profile photo upload timed out.'));
    xhr.timeout = 30000;
    xhr.send(form);
  });
};

export const removeProfilePhoto = async () => (await apiFetch('/auth/profile/photo', { method: 'DELETE' }))?.data || {};

export const updateUserStatus = async (userId, status) =>
  (await apiFetch(`/system/users/${encodeURIComponent(userId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  }))?.data || {};

export const saveSystemSettings = async (payload) =>
  (await apiFetch('/system/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  }))?.data || {};

export const deleteLivestock = async (id) =>
  apiFetch(`/data/livestock/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const updateLivestock = async (payload) =>
  (await apiFetch('/data/livestock', { method: 'PUT', body: JSON.stringify(payload) }))?.data?.items || [];

export const deleteVaccination = async (id) =>
  apiFetch(`/vaccinations/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const fetchVaccinations = async () => safe('/vaccinations');

export const fetchVeterinaryAssistance = async () => safe('/veterinary-assistance');

export const triggerEmergencyAssistance = async (payload = {}) =>
  (await apiFetch('/veterinary-assistance/emergency', { method: 'POST', body: JSON.stringify(payload) }))?.data?.item || {};

export const cancelVeterinaryAssistance = async (id) =>
  (await apiFetch(`/veterinary-assistance/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }))?.data?.item || {};

export const fetchProfessionals = async ({ state = '', district = '', taluka = '' } = {}) => {
  const q = new URLSearchParams();
  if (state) q.append('state', state);
  if (district) q.append('district', district);
  if (taluka) q.append('taluka', taluka);
  const res = await apiFetch(`/veterinary-assistance/professionals?${q.toString()}`).catch(() => ({ data: { items: [] } }));
  return res?.data?.items || [];
};

export const fetchFarmerAmuHistory = async () => {
  const r = await apiFetch('/ml/amu/history');
  return Array.isArray(r?.records) ? r.records : (r?.data?.records || []);
};

export const fetchFarmerMrlHistory = async () => {
  const r = await apiFetch('/ml/mrl/history');
  return Array.isArray(r?.records) ? r.records : (r?.data?.records || []);
};

export const fetchNotifications = async () => {
  const r = await apiFetch('/notifications?limit=100');
  return items(r);
};

export const markNotificationRead = async (id) =>
  apiFetch(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });

export const saveFarm = async (payload) => {
  try {
    const r = await apiFetch('/farms', { method: 'POST', body: JSON.stringify(payload) });
    return r?.data?.farm || r?.data?.item;
  } catch (_) {
    const r = await apiFetch('/data/farm', { method: 'POST', body: JSON.stringify(payload) });
    return r?.data?.item;
  }
};

// ============================================================
// DEALER SPECIFIC SERVICE LAYER
// ============================================================

export const fetchDealerDirectory = async () => {
  const res = await apiFetch('/dealer/directory');
  return res?.data?.items || [];
};

export const fetchDealerMrlProcurement = async () => {
  const res = await apiFetch('/ml/dealer/mrl-procurement');
  return res?.records || res?.data?.records || [];
};

export const fetchDealerFarmers = async () => {
  return safe('/data/farmers');
};

export const addDealerFarmer = async (farmer) => {
  const current = await fetchDealerFarmers();
  const alreadyExists = current.some(
    (f) =>
      (farmer.farmerId && f.farmerId === farmer.farmerId) ||
      (farmer.phone && f.phone === farmer.phone) ||
      (farmer.farmId && f.farmId === farmer.farmId)
  );
  if (alreadyExists) {
    throw new Error('This farmer is already connected to your supplier network.');
  }
  const payload = {
    farmerId: farmer.farmerId || farmer.id || '',
    farmerName: farmer.farmerName || farmer.fullName || farmer.name || '',
    farmId: farmer.farmId || '',
    farmName: farmer.farmName || '',
    phone: farmer.phone || farmer.mobile || farmer.mobileNumber || '',
    mobile: farmer.phone || farmer.mobile || farmer.mobileNumber || '',
    village: farmer.village || farmer.villageArea || '',
    district: farmer.district || '',
    state: farmer.state || 'Maharashtra',
    products: farmer.products || farmer.availableProducts || ['Milk'],
    status: farmer.status || 'Active',
    verified: true,
    connectedAt: new Date().toISOString(),
  };
  return apiFetch('/data/farmers', { method: 'POST', body: JSON.stringify(payload) });
};

export const saveDealerFarmers = async (farmersList) => {
  return apiFetch('/data/farmers', { method: 'PUT', body: JSON.stringify(farmersList) });
};

export const fetchDealerPurchases = async () => {
  return safe('/data/purchases');
};

export const recordDealerPurchase = async (purchaseData) => {
  return apiFetch('/data/purchases', { method: 'POST', body: JSON.stringify(purchaseData) });
};

export const saveDealerPurchases = async (purchasesList) => {
  return apiFetch('/data/purchases', { method: 'PUT', body: JSON.stringify(purchasesList) });
};

export const fetchDealerQualityRecords = async () => {
  return safe('/data/quality');
};

export const recordDealerQuality = async (qualityData) => {
  return apiFetch('/data/quality', { method: 'POST', body: JSON.stringify(qualityData) });
};

export const fetchDealerAlerts = async () => {
  return safe('/data/alerts');
};

export const fetchDealerNotifications = async () => {
  return safe('/notifications');
};

export const markAllDealerNotificationsRead = async () => {
  return apiFetch('/notifications/read-all', { method: 'PATCH' });
};

export const validateDealerWithdrawal = (farmer, productType = 'milk', mrlRecords = []) => {
  if (!farmer) return { isSafe: true, reason: null, resumeDate: null };
  const fid = String(farmer.farmerId || farmer.id || '').trim();
  const farmId = String(farmer.farmId || '').trim();

  const match = mrlRecords.find((r) => {
    const rfId = String(r.farmerId || '').trim();
    const rFarmId = String(r.farmId || '').trim();
    return (fid && rfId === fid) || (farmId && rFarmId === farmId);
  });

  if (!match) return { isSafe: true, reason: null, resumeDate: null };

  const isMilk = String(productType).toLowerCase().includes('milk');
  const status = isMilk ? match.milkSafetyStatus : match.eggSafetyStatus;
  const isRestricted =
    status === 'RESTRICTED' ||
    status === 'UNSAFE' ||
    status === 'WITHDRAWAL_ACTIVE' ||
    status === 'DO NOT COLLECT' ||
    match.withdrawalActive === true;

  return {
    isSafe: !isRestricted,
    reason: match.procurementRationale || match.reason || 'Active veterinary withdrawal restriction in progress.',
    resumeDate: match.resumeDate || match.withdrawalEndDate || null,
    daysRemaining: match.daysRemaining || 0,
    drugName: match.drugName || 'Veterinary Medication',
    animalTag: match.animalTag || match.tagId || 'Herd',
  };
};

export const fetchDealerProfile = async () => {
  return safe('/data/profile_settings');
};

export const updateDealerProfile = async (profileData) => {
  return apiFetch('/data/profile_settings', { method: 'POST', body: JSON.stringify(profileData) });
};





