import { get, post } from './client';

export async function listNotifications(limit = 50) {
  const res = await get(`/notifications?limit=${encodeURIComponent(limit)}`);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function markNotificationRead(id) {
  return post(`/notifications/${encodeURIComponent(id)}/read`, {});
}

