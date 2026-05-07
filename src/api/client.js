import { apiUrl } from './config';
import { keysToCamel } from './transform';
import { clearAuthState, getToken } from './token';

export class ApiError extends Error {
  constructor(message, { status, code, errors, body } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.body = body;
  }
}

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function handleAuthExpired() {
  clearAuthState();
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
}

/**
 * @param {string} path - path under /api/v1, e.g. '/auth/login'
 * @param {object} options
 */
export async function request(path, options = {}) {
  const { method = 'GET', body, headers = {}, skipAuth = false, raw = false } = options;
  const url = apiUrl(path);

  const h = {
    Accept: 'application/json',
    ...headers,
  };

  const token = !skipAuth ? getToken() : null;
  const hadAuthToken = Boolean(token);
  if (hadAuthToken) {
    h.Authorization = `Bearer ${token}`;
  }

  // No local token for a protected call: move user to login immediately.
  if (!skipAuth && !hadAuthToken && typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.assign('/login');
  }

  let fetchBody = body;
  if (body !== undefined && body !== null) {
    if (body instanceof FormData) {
      fetchBody = body;
    } else if (typeof body === 'object' && !raw) {
      h['Content-Type'] = 'application/json';
      fetchBody = JSON.stringify(body);
    }
  }

  const response = await fetch(url, {
    method,
    headers: h,
    body: fetchBody,
  });

  const data = await parseJsonSafe(response);

  // Only invalidate session if this request actually used bearer auth.
  if (response.status === 401 && !skipAuth && hadAuthToken) {
    handleAuthExpired();
  }

  if (!response.ok) {
    const message = (data && data.message) || response.statusText || 'Request failed';
    const code = data && data.code;
    const errors = data && data.errors;
    throw new ApiError(message, { status: response.status, code, errors, body: data });
  }

  if (data === null) return null;
  return keysToCamel(data);
}

export function get(path, opts) {
  return request(path, { ...opts, method: 'GET' });
}

export function post(path, body, opts) {
  return request(path, { ...opts, method: 'POST', body });
}

export function patch(path, body, opts) {
  return request(path, { ...opts, method: 'PATCH', body });
}

export function del(path, opts) {
  return request(path, { ...opts, method: 'DELETE' });
}

/**
 * Multipart POST (file upload). Do not JSON-stringify body.
 */
export function postForm(path, formData, opts = {}) {
  return request(path, {
    ...opts,
    method: 'POST',
    body: formData,
    headers: {},
  });
}
