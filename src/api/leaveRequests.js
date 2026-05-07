import { get, patch, post } from './client';
import { keysToSnake } from './transform';

export async function listLeaveRequests(params = {}) {
  const q = new URLSearchParams(params).toString();
  const path = q ? `/leave-requests?${q}` : '/leave-requests';
  const res = await get(path);
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function listMyLeaveRequests() {
  const res = await get('/leave-requests/mine');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function getLeaveRequest(id) {
  return get(`/leave-requests/${encodeURIComponent(id)}`);
}

export async function createLeaveRequest(body) {
  return post('/leave-requests', keysToSnake(body));
}

export async function updateLeaveRequest(id, body) {
  return patch(`/leave-requests/${encodeURIComponent(id)}`, keysToSnake(body));
}

export async function listHodLeaveInbox() {
  const res = await get('/leave-requests/hod-inbox');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function hodApproveLeaveRequest(id) {
  return post(`/leave-requests/${encodeURIComponent(id)}/hod/approve`, {});
}

export async function hodRejectLeaveRequest(id, rejectionReason) {
  return post(`/leave-requests/${encodeURIComponent(id)}/hod/reject`, keysToSnake({ rejectionReason }));
}

export async function listHrLeaveInbox() {
  const res = await get('/leave-requests/hr-inbox');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function hrApproveLeaveRequest(id) {
  return post(`/leave-requests/${encodeURIComponent(id)}/hr/approve`, {});
}

export async function hrRejectLeaveRequest(id, rejectionReason) {
  return post(`/leave-requests/${encodeURIComponent(id)}/hr/reject`, keysToSnake({ rejectionReason }));
}

export async function listWagesApprovedLeaveRequests() {
  const res = await get('/leave-requests/wages');
  if (Array.isArray(res)) return res;
  return res.data || [];
}
