import { apiFetch } from '../../../services/apiClient';

const toQuery = (params = {}) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') q.set(key, value);
  });
  return q.toString() ? `?${q.toString()}` : '';
};

const request = async (path, params = {}) => {
  const response = await apiFetch(`${path}${toQuery(params)}`);
  return response?.data || {};
};

export const governmentData = {
  overview: (params = {}) => request('/government/overview', params),
  districts: (params = {}) => request('/government/districts', params),
  surveillance: (params = {}) => request('/government/surveillance', params),
  riskMap: (params = {}) => request('/government/risk-map', params),
  vaccinations: (params = {}) => request('/government/vaccinations', params),
  treatments: (params = {}) => request('/government/treatments', params),
  laboratory: (params = {}) => request('/government/laboratory', params),
  fieldOperations: (params = {}) => request('/government/field-operations', params),
  mortality: (params = {}) => request('/government/mortality', params),
  advisories: (params = {}) => request('/government/advisories', params),
  reports: (params = {}) => request('/government/reports', params),
  dataQuality: (params = {}) => request('/government/data-quality', params),
};

export default governmentData;
