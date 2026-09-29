const DEFAULT_URL = 'http://10.188.137.33:5001/api';
const rawApiUrl = String(process.env.EXPO_PUBLIC_API_URL || '').trim();

// Physical Android phone development: Disallow device-local loopbacks (localhost / 127.0.0.1)
// which would mistakenly resolve to the mobile phone itself instead of the host laptop.
const isLocalLoopback = rawApiUrl.includes('localhost') || rawApiUrl.includes('127.0.0.1');
const resolvedUrl = (rawApiUrl && !isLocalLoopback) ? rawApiUrl : DEFAULT_URL;

export const API_BASE_URL = String(resolvedUrl).replace(/\/$/, '');

// Development log: Safely log runtime API Base URL without exposing sensitive data
if (__DEV__) {
  console.log(`[JeevRaksha API] Base URL: ${API_BASE_URL}`);
}

let accessToken = null;
const deviceId = `jr-mobile-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const setAccessToken = (token) => { accessToken = token || null; };
export const clearAccessToken = () => { accessToken = null; };
export const getAccessToken = () => accessToken;

const parse = async (response) => {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: text.slice(0, 160) };
  }
};

const extractErrorMessage = (body, status, fallback = 'Request failed.') => {
  if (body?.error?.message) return body.error.message;
  if (body?.message) return body.message;
  if (status === 400) return 'Invalid request details provided.';
  if (status === 401) return 'Authentication failed. Please verify your OTP or credentials.';
  if (status === 403) return 'Access denied. Account is inactive or unverified.';
  if (status === 404) return 'The requested resource or account was not found.';
  if (status === 429) return 'Too many attempts. Please wait before retrying.';
  if (status >= 500) return 'JeevRaksha server encountered an issue. Please try again shortly.';
  return fallback;
};

export const apiFetch = async (endpoint, options = {}, config = {}) => {
  const headers = { ...(options.headers || {}), 'X-Device-Id': deviceId };
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const timeoutMs = config.timeout || 15000;
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include',
      signal: controller.signal,
    });
  } catch (networkError) {
    clearTimeout(timerId);
    if (networkError.name === 'AbortError' || String(networkError.message || '').toLowerCase().includes('aborted')) {
      throw new Error(`Request timed out. Unable to reach JeevRaksha server at ${API_BASE_URL}. Ensure your backend server is active on port 5001.`);
    }
    throw new Error(
      `Unable to connect to JeevRaksha server at ${API_BASE_URL}. Check that your phone and laptop are on the same Wi-Fi network.`
    );
  } finally {
    clearTimeout(timerId);
  }

  const body = await parse(response);

  // Automatic token refresh on 401
  if (response.status === 401 && config.retryOn401 !== false && endpoint !== '/auth/refresh') {
    try {
      const refreshed = await apiFetch('/auth/refresh', { method: 'POST' }, { retryOn401: false });
      if (refreshed?.data?.accessToken) {
        setAccessToken(refreshed.data.accessToken);
        return apiFetch(endpoint, options, { retryOn401: false });
      }
    } catch (_) {}
  }

  if (!response.ok || body?.success === false) {
    const error = new Error(extractErrorMessage(body, response.status));
    error.status = response.status;
    error.body = body;
    throw error;
  }

  return body;
};
