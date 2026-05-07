/**
 * Single source of truth for the Laravel API base URL and path prefix.
 * Set REACT_APP_API_BASE_URL in .env (e.g. https://api.example.com or http://localhost:8000).
 */
const rawBase = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';

export const API_BASE_URL = rawBase.replace(/\/$/, '');

export const API_PREFIX = '/api/v1';

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${API_PREFIX}${p}`;
}
