import { del, get, patch, post } from './client';
import { keysToSnake } from './transform';

export async function listHolidays() {
  const res = await get('/holidays');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function createHoliday(body) {
  return post('/holidays', keysToSnake(body));
}

export async function updateHoliday(id, body) {
  return patch(`/holidays/${encodeURIComponent(id)}`, keysToSnake(body));
}

export async function deleteHoliday(id) {
  return del(`/holidays/${encodeURIComponent(id)}`);
}
