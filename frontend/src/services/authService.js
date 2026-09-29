import { apiFetch, apiFetchBlob, clearAccessToken, refreshAccessToken, setAccessToken } from './apiClient';

export const ROLES = {
  FARMER: 'Farmer',
  PARAVETERINARY: 'Paraveterinary Worker',
  VETERINARIAN: 'Veterinarian',
  LABORATORY: 'Laboratory Officer',
  GOVERNMENT: 'Government Veterinary Authority',
  SYSTEM: 'System Authority',
  DEALER: 'Dealer',
};

export const ROLE_PATHS = {
  [ROLES.FARMER]: '/farmer/dashboard',
  [ROLES.PARAVETERINARY]: '/paraveterinary/dashboard',
  [ROLES.VETERINARIAN]: '/veterinarian/dashboard',
  [ROLES.LABORATORY]: '/laboratory/dashboard',
  [ROLES.GOVERNMENT]: '/government/dashboard',
  [ROLES.SYSTEM]: '/system/dashboard',
  [ROLES.DEALER]: '/dealer/dashboard',
};

export const normalizeRole = (roleInput) => {
  if (!roleInput) return '';
  const raw = typeof roleInput === 'object' ? (roleInput.role || roleInput.roleName || '') : String(roleInput);
  const normalized = String(raw).trim().toLowerCase().replace(/[\s_-]+/g, '_');

  if (normalized.includes('farmer')) return ROLES.FARMER;
  if (normalized.includes('dealer')) return ROLES.DEALER;
  if (normalized.includes('paravet') || normalized.includes('para_veterinary')) return ROLES.PARAVETERINARY;
  // Government Veterinary Authority contains the word 'veterinary'; check
  // government/system roles before the generic veterinarian match.
  if (normalized.includes('gov') || normalized.includes('government') || normalized.includes('support_authority')) return ROLES.GOVERNMENT;
  if (normalized.includes('sys') || normalized.includes('system') || normalized.includes('admin') || normalized.includes('administrator')) return ROLES.SYSTEM;
  if (normalized.includes('lab')) return ROLES.LABORATORY;
  if (normalized.includes('vet')) return ROLES.VETERINARIAN;

  return raw;
};

export const getRoleDashboardPath = (roleInput) => {
  if (!roleInput) return '/login';

  const role = typeof roleInput === 'object' ? roleInput.role : roleInput;
  if (!role) return '/login';
  if (ROLE_PATHS[role]) return ROLE_PATHS[role];

  const normalized = String(role).trim().toLowerCase().replace(/_/g, ' ');
  if (normalized.includes('farmer')) return '/farmer/dashboard';
  if (normalized.includes('dealer')) return '/dealer/dashboard';
  if (normalized.includes('paraveterinary') || normalized.includes('paravet') || normalized.includes('para_veterinary')) return '/paraveterinary/dashboard';
  if (normalized.includes('veterinarian')) return '/veterinarian/dashboard';
  if (normalized.includes('lab')) return '/laboratory/dashboard';
  if (normalized.includes('government') || normalized.includes('gov') || normalized.includes('support_authority')) return '/government/dashboard';
  if (normalized.includes('system') || normalized.includes('admin') || normalized.includes('administrator')) return '/system/dashboard';

  return '/login';
};

const data = (response) => response?.data || {};

export const authService = {
  requestRegistrationOtp: async (userData) => {
    const response = await apiFetch('/auth/register/request-otp', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return data(response);
  },

  verifyRegistrationOtp: async (mobile, otp) => {
    const response = await apiFetch('/auth/register/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp }),
    });
    setAccessToken(data(response).accessToken);
    return data(response).user;
  },

  loginWithPassword: async (email, password, role) => {
    const response = await apiFetch('/auth/login/password', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    });
    setAccessToken(data(response).accessToken);
    return data(response).user;
  },

  requestFarmerLoginOtp: async (mobile) => {
    const response = await apiFetch('/auth/login/farmer/request-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile }),
    });
    return data(response);
  },

  verifyFarmerLoginOtp: async (mobile, otp) => {
    const response = await apiFetch('/auth/login/farmer/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp }),
    });
    setAccessToken(data(response).accessToken);
    return data(response).user;
  },

  requestDealerLoginOtp: async (mobile) => {
    const response = await apiFetch('/auth/login/dealer/request-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile }),
    });
    return data(response);
  },

  verifyDealerLoginOtp: async (mobile, otp) => {
    const response = await apiFetch('/auth/login/dealer/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp }),
    });
    setAccessToken(data(response).accessToken);
    return data(response).user;
  },

  requestPasswordResetOtp: async (mobile) => {
    const response = await apiFetch('/auth/password/forgot/request-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile }),
    });
    return data(response);
  },

  verifyPasswordResetOtp: async (mobile, otp) => {
    const response = await apiFetch('/auth/password/forgot/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp }),
    });
    return data(response).resetToken;
  },

  resetPassword: async (resetToken, newPassword) => {
    const response = await apiFetch('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({ resetToken, newPassword }),
    });
    return response;
  },

  refresh: async () => {
    const session = await refreshAccessToken();
    return session.user;
  },

  getCurrentUser: async () => {
    const response = await apiFetch('/auth/me');
    return data(response).user;
  },

  logout: async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' }, { retryOn401: false });
    } finally {
      clearAccessToken();
    }
  },

  updateProfile: async (payload) => {
    const response = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data(response).user || payload;
  },

  getProfilePhoto: async () => apiFetchBlob('/auth/profile/photo'),

  uploadProfilePhoto: async (file) => {
    const form = new FormData();
    form.append('photo', file);
    const response = await apiFetch('/auth/profile/photo', { method: 'POST', body: form });
    return data(response);
  },

  removeProfilePhoto: async () => apiFetch('/auth/profile/photo', { method: 'DELETE' }),
};
