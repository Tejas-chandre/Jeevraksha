const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://jeevraksha-0i6s.onrender.com/api').replace(/\/$/, '');let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const clearAccessToken = () => {
  accessToken = null;
};

const getDeviceId = () => {
  const key = 'jeevraksha_device_id';
  let deviceId = localStorage.getItem(key);
  if (!deviceId) {
    deviceId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(key, deviceId);
  }
  return deviceId;
};

const parseResponse = async (response) => {
  const text = await response.text();
  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: text };
  }
};

const errorMessage = (body, fallback = 'Request failed.') =>
  body?.error?.message || body?.message || fallback;

export const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Id': getDeviceId(),
    },
  })
    .then(async (response) => {
      const body = await parseResponse(response);
      if (!response.ok || !body.success) {
        clearAccessToken();
        throw new Error(errorMessage(body, 'Session refresh failed.'));
      }

      setAccessToken(body.data.accessToken);
      return body.data;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

export const apiFetch = async (endpoint, options = {}, config = {}) => {
  const { retryOn401 = true } = config;
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  headers.set('X-Device-Id', getDeviceId());

  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retryOn401 && !endpoint.startsWith('/auth/refresh')) {
    try {
      await refreshAccessToken();
      return apiFetch(endpoint, options, { retryOn401: false });
    } catch {
      clearAccessToken();
    }
  }

  const body = await parseResponse(response);

  if (!response.ok || body.success === false) {
    const error = new Error(errorMessage(body));
    error.status = response.status;
    error.data = body;
    throw error;
  }

  return body;
};

export const apiFetchBlob = async (endpoint, options = {}, config = {}) => {
  const { retryOn401 = true } = config;
  const headers = new Headers(options.headers || {});
  headers.set('X-Device-Id', getDeviceId());
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && retryOn401 && !endpoint.startsWith('/auth/refresh')) {
    await refreshAccessToken();
    return apiFetchBlob(endpoint, options, { retryOn401: false });
  }
  if (!response.ok) {
    let message = 'Request failed.';
    try { const body = await response.json(); message = errorMessage(body, message); } catch { /* binary/empty error */ }
    const error = new Error(message); error.status = response.status; throw error;
  }
  return response.blob();
};

export { API_BASE_URL };
