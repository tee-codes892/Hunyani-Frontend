import { del, get, patch, post } from './client';
import { keysToSnake } from './transform';

export async function listNoticesAdmin(params = {}) {
  const q = new URLSearchParams(params).toString();
  const path = q ? `/notices?${q}` : '/notices';
  const res = await get(path);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function listNoticesForMe() {
  const res = await get('/notices/for-me');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function listPublicNotices(limit = 3) {
  const res = await get(`/notices/public?limit=${limit}`, { skipAuth: true });
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function getNotice(id) {
  return get(`/notices/${encodeURIComponent(id)}`);
}

export async function createNotice(body) {
  return post('/notices', keysToSnake(body));
}

export async function updateNotice(id, body) {
  return patch(`/notices/${encodeURIComponent(id)}`, keysToSnake(body));
}

export async function deleteNotice(id) {
  return del(`/notices/${encodeURIComponent(id)}`);
}
