import { del, get, patch, post } from './client';
import { keysToSnake } from './transform';

export async function listEvents(params = {}) {
  const q = new URLSearchParams(params).toString();
  const path = q ? `/events?${q}` : '/events';
  const res = await get(path);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function createEvent(body) {
  return post('/events', keysToSnake(body));
}

export async function updateEvent(id, body) {
  return patch(`/events/${encodeURIComponent(id)}`, keysToSnake(body));
}

export async function deleteEvent(id) {
  return del(`/events/${encodeURIComponent(id)}`);
}

/** Public landing page (no auth) — backend must allow guest read or returns 401 */
export async function listPublicEvents(params = {}) {
  const q = new URLSearchParams(params).toString();
  const path = q ? `/events?${q}` : '/events';
  const res = await get(path, { skipAuth: true });
  if (Array.isArray(res)) return res;
  return res.data || [];
}
