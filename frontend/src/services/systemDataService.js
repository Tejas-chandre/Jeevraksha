import { apiFetch } from './apiClient';

const data = async (path, options) => {
  const response = await apiFetch(path, options);
  return response?.data || {};
};

export const systemDataService = {
  overview: () => data('/system/overview'),
  users: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k,v]) => { if (v) q.set(k,v); });
    return data(`/system/users${q.toString() ? `?${q.toString()}` : ''}`);
  },
  updateUserStatus: (userId, status) => data(`/system/users/${userId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  roles: () => data('/system/roles'),
  monitoring: () => data('/system/monitoring'),
  auditLogs: () => data('/system/audit-logs'),
  settings: () => data('/system/settings'),
  saveSettings: (payload) => data('/system/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};

export default systemDataService;
