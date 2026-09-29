import * as SecureStore from 'expo-secure-store';
import { apiFetch, clearAccessToken, setAccessToken, getAccessToken } from './api';
import { MOBILE_ROLES, normalizeRole } from '../config/roles';

const SESSION_KEY = 'jeevraksha.mobile.session.v1';

const normalizeUser = (value) => {
  if (!value) return null;
  const id = value.id || value._id || '';
  const fullName = value.fullName || value.name || '';
  const profile = value.profile || {};
  return {
    ...profile,
    ...value,
    id,
    _id: id,
    fullName,
    name: fullName,
    role: normalizeRole(value.role),
    profile,
    mobile: value.mobile || value.phone || '',
    phone: value.phone || value.mobile || '',
    village: value.village || profile.village || profile.villageArea || '',
    district: value.district || profile.district || '',
    state: value.state || profile.state || 'Maharashtra',
    address: value.address || profile.address || '',
    businessName: value.businessName || profile.businessName || '',
    regNumber: value.regNumber || profile.regNumber || profile.registrationNumber || '',
    employeeId: value.employeeId || profile.employeeId || '',
    labName: value.labName || profile.labName || '',
    labId: value.labId || profile.labId || '',
  };
};
const assertMobileRole = (user) => {
  if (user && !MOBILE_ROLES.includes(user.role)) {
    clearAccessToken();
    throw new Error('This account is available through the JeevRaksha web portal.');
  }
  return user;
};

const persistSession = async (accessToken, user) => {
  if (!accessToken || !user) return;
  try { await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify({ accessToken, user })); } catch (_) { }
};
const clearStoredSession = async () => {
  try { await SecureStore.deleteItemAsync(SESSION_KEY); } catch (_) { }
};

const session = async (response) => {
  const data = response?.data || {};
  if (data.accessToken) setAccessToken(data.accessToken);
  const user = assertMobileRole(normalizeUser(data.user));
  if (data.accessToken && user) await persistSession(data.accessToken, user);
  return user;
};

export const auth = {
  requestMobileOtp: (mobile) => apiFetch('/auth/login/mobile/request-otp', { method: 'POST', body: JSON.stringify({ mobile }) }),
  verifyMobileOtp: async (mobile, otp) => session(await apiFetch('/auth/login/mobile/verify-otp', { method: 'POST', body: JSON.stringify({ mobile, otp }) })),
  passwordLogin: async (email, password) => session(await apiFetch('/auth/login/mobile/password', { method: 'POST', body: JSON.stringify({ email, password }) })),
  requestRegistrationOtp: (payload) => apiFetch('/auth/register/request-otp', { method: 'POST', body: JSON.stringify(payload) }),
  verifyRegistrationOtp: async (mobile, otp) => session(await apiFetch('/auth/register/verify-otp', { method: 'POST', body: JSON.stringify({ mobile, otp }) })),
  requestPasswordResetOtp: (mobile) => apiFetch('/auth/password/forgot/request-otp', { method: 'POST', body: JSON.stringify({ mobile }) }),
  verifyPasswordResetOtp: (mobile, otp) => apiFetch('/auth/password/forgot/verify-otp', { method: 'POST', body: JSON.stringify({ mobile, otp }) }),
  resetPassword: (resetToken, newPassword) => apiFetch('/auth/password/reset', { method: 'POST', body: JSON.stringify({ resetToken, newPassword }) }),
  me: async () => {
    const response = await apiFetch('/auth/me');
    return assertMobileRole(normalizeUser(response?.data?.user));
  },
  restore: async () => {
    try {
      const raw = await SecureStore.getItemAsync(SESSION_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.accessToken) {
          setAccessToken(saved.accessToken);
          try {
            const user = await auth.me();
            if (user) {
              await persistSession(saved.accessToken, user);
              return user;
            }
          } catch (meError) {
            clearAccessToken();
            await clearStoredSession();
            return null;
          }
        }
      }
      return null;
    } catch (_) {
      clearAccessToken();
      await clearStoredSession();
      return null;
    }
  },
  logout: async () => {
    try { await apiFetch('/auth/logout', { method: 'POST' }, { retryOn401: false }); } catch (_) {}
    clearAccessToken();
    await clearStoredSession();
  },
  updateProfile: async (payload) => {
    const response = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) });
    const user = normalizeUser(response?.data?.user || payload);
    const token = getAccessToken();
    if (token && user) {
      await persistSession(token, user);
    }
    return user;
  },
};
