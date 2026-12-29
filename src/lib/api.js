const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const ACCESS_TOKEN_KEY = 'turn_and_burn_access_token';
const REFRESH_TOKEN_KEY = 'turn_and_burn_refresh_token';
const USER_KEY = 'turn_and_burn_user';

const AUTH_BYPASS_PATHS = [
  '/auth/refresh',
  '/auth/login',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/verify-otp',
  '/auth/reset-password',
];

export class ApiError extends Error {
  constructor(message, { status, data } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/* ---------- Auth event listeners (for reactive store sync) ---------- */

const authListeners = new Set();
const expiredListeners = new Set();
let refreshPromise = null;
let handlingExpiry = false;

export function onAuthChange(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

export function onSessionExpired(listener) {
  expiredListeners.add(listener);
  return () => expiredListeners.delete(listener);
}

function emitAuthChange() {
  const snapshot = getSessionSnapshot();
  authListeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // ignore listener error
    }
  });
}

function handleSessionExpired() {
  const hadSession = Boolean(getAccessToken() || getRefreshToken() || getCurrentUser());
  clearSession();
  if (!hadSession || handlingExpiry) return;
  handlingExpiry = true;
  expiredListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener error
    }
  });
  setTimeout(() => {
    handlingExpiry = false;
  }, 500);
}

function getUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  if (!API_BASE_URL) {
    throw new ApiError('VITE_API_BASE_URL is not configured.');
  }
  return `${API_BASE_URL}/${String(path).replace(/^\/+/, '')}`;
}

async function readResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return response.json();
  return response.text();
}

function isAuthBypassPath(path = '') {
  return AUTH_BYPASS_PATHS.some((p) => String(path).includes(p));
}

export function isTokenExpired(token, skewSeconds = 15) {
  if (!token || typeof token !== 'string') return true;
  const parts = token.split('.');
  if (parts.length !== 3) return false; // non-JWT opaque token; let server validate
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64);
    const payload = JSON.parse(json);
    if (typeof payload.exp !== 'number') return false;
    return Date.now() >= (payload.exp - skewSeconds) * 1000;
  } catch {
    return false;
  }
}

/**
 * Single-flight refresh so parallel 401 responses share one /auth/refresh request.
 * Saves both rotated accessToken and refreshToken when returned.
 */
export async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const refreshRes = await fetch(getUrl('/auth/refresh'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!refreshRes.ok) {
        return null;
      }

      const refreshData = await readResponse(refreshRes);
      const newAccessToken = refreshData?.data?.accessToken || refreshData?.accessToken;
      const newRefreshToken = refreshData?.data?.refreshToken || refreshData?.refreshToken;

      if (!newAccessToken) return null;

      setAccessToken(newAccessToken);
      if (newRefreshToken) {
        setRefreshToken(newRefreshToken);
      }
      return newAccessToken;
    } catch (refreshErr) {
      console.warn('Auto token refresh failed:', refreshErr);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest(path, options = {}) {
  const { body, headers, _retried = false, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');

  let requestBody = body;
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json');
    requestBody = JSON.stringify(body);
  }

  const bypassAuth = isAuthBypassPath(path);
  let token = getAccessToken();

  // Proactively refresh before sending if JWT access token is already expired
  if (!bypassAuth && token && isTokenExpired(token)) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      token = refreshed;
    } else {
      handleSessionExpired();
      throw new ApiError('Your session has expired. Please log in again.', { status: 401 });
    }
  }

  if (token) requestHeaders.set('Authorization', `Bearer ${token}`);

  let response = await fetch(getUrl(path), {
    ...requestOptions,
    body: requestBody,
    headers: requestHeaders,
  });

  // Single-flight token refresh on 401 for authenticated endpoints
  if (response.status === 401 && !bypassAuth && !_retried) {
    const hadToken = Boolean(token);
    const newAccessToken = await refreshAccessToken();

    if (newAccessToken) {
      requestHeaders.set('Authorization', `Bearer ${newAccessToken}`);
      response = await fetch(getUrl(path), {
        ...requestOptions,
        body: requestBody,
        headers: requestHeaders,
      });
    } else if (hadToken) {
      handleSessionExpired();
      throw new ApiError('Your session has expired. Please log in again.', { status: 401 });
    }
  }

  // If still 401 after refresh retry on an authenticated call, expire the session
  if (response.status === 401 && !bypassAuth && getAccessToken()) {
    handleSessionExpired();
  }

  const data = await readResponse(response);

  if (!response.ok) {
    let message = 'API request failed';
    if (data && typeof data === 'object') {
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        message = data.errors.join(', ');
      } else if (data.message) {
        message = data.message;
      } else if (data.error) {
        message = data.error;
      }
    } else if (typeof data === 'string' && data) {
      message = data;
    } else {
      message = `API request failed with status ${response.status}`;
    }
    throw new ApiError(message, { status: response.status, data });
  }

  return data;
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token) {
  if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token);
  else localStorage.removeItem(ACCESS_TOKEN_KEY);
  emitAuthChange();
}

export function setRefreshToken(token) {
  if (token) localStorage.setItem(REFRESH_TOKEN_KEY, token);
  else localStorage.removeItem(REFRESH_TOKEN_KEY);
  emitAuthChange();
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setCurrentUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
  emitAuthChange();
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getSessionSnapshot() {
  const accessToken = getAccessToken();
  return {
    accessToken,
    refreshToken: getRefreshToken(),
    user: getCurrentUser(),
    isAuthenticated: Boolean(accessToken),
  };
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  emitAuthChange();
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

/**
 * Checks backend server health (GET /health at server root).
 */
export async function checkHealth() {
  const serverUrl = API_BASE_URL.replace(/\/api\/v\d+\/?$/i, '');
  if (!serverUrl) throw new ApiError('VITE_API_BASE_URL is not configured.');
  const res = await fetch(`${serverUrl}/health`, { headers: { Accept: 'application/json' } });
  const data = await readResponse(res);
  if (!res.ok) throw new ApiError('Health check failed', { status: res.status, data });
  return data;
}

let cachedUploadLimits = null;
/**
 * Fetches server upload limits for vehicle photos (GET /content/upload-limits).
 */
export async function getUploadLimits() {
  if (cachedUploadLimits) return cachedUploadLimits;
  try {
    const res = await apiRequest('/content/upload-limits');
    cachedUploadLimits = res?.data || res;
    return cachedUploadLimits;
  } catch {
    return null;
  }
}

/**
 * Google Maps backend proxy helpers (all /maps/* endpoints).
 */
export const mapsApi = {
  getConfig: () => apiRequest('/maps/config'),
  autocomplete: (input, country = 'US') =>
    apiRequest(`/maps/autocomplete?input=${encodeURIComponent(input)}&country=${encodeURIComponent(country)}`),
  reverseGeocode: (lat, lng) =>
    apiRequest(`/maps/reverse-geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`),
  geocode: (address) =>
    apiRequest(`/maps/geocode?address=${encodeURIComponent(address)}`),
  nearby: (lat, lng, radiusMeters = 5000) =>
    apiRequest(`/maps/nearby?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&radiusMeters=${encodeURIComponent(radiusMeters)}`),
  placeDetails: (placeId) =>
    apiRequest(`/maps/places/${encodeURIComponent(placeId)}`),
};

/**
 * Downloads a file from an authenticated endpoint (e.g. CSV or PDF),
 * extracting the filename from Content-Disposition if present.
 * Handles 401 refresh and session expiry.
 */
export async function downloadFile(path, defaultFilename = 'download') {
  let token = getAccessToken();

  if (token && isTokenExpired(token)) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      token = refreshed;
    } else {
      handleSessionExpired();
      throw new ApiError('Your session has expired. Please log in again.', { status: 401 });
    }
  }

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response = await fetch(getUrl(path), {
    method: 'GET',
    headers,
  });

  if (response.status === 401 && token) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await fetch(getUrl(path), {
        method: 'GET',
        headers: { Authorization: `Bearer ${refreshed}` },
      });
    } else {
      handleSessionExpired();
      throw new ApiError('Your session has expired. Please log in again.', { status: 401 });
    }
  }

  if (!response.ok) {
    if (response.status === 401 && getAccessToken()) {
      handleSessionExpired();
    }
    let errorText = 'File download failed';
    try {
      const errJson = await response.json();
      errorText = errJson.message || errorText;
    } catch {
      errorText = `Download failed with status ${response.status}`;
    }
    throw new ApiError(errorText, { status: response.status });
  }

  const disposition = response.headers.get('content-disposition');
  let filename = defaultFilename;
  if (disposition && disposition.includes('filename=')) {
    const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (match && match[1]) {
      filename = match[1].replace(/['"]/g, '').trim();
    }
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}
