import { del, get, patch, post } from './client';
import { keysToSnake } from './transform';

export async function listEmployees() {
  const res = await get('/employees');
  if (Array.isArray(res)) return res;
  return res.data || res.items || [];
}

export async function listTeamEmployees() {
  const res = await get('/employees/team');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function listPayrollEmployees() {
  const res = await get('/employees/payroll');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function getEmployee(id) {
  return get(`/employees/${encodeURIComponent(id)}`);
}

export async function getEmployeeByEmail(email) {
  const e = encodeURIComponent(email.trim().toLowerCase());
  return get(`/employees/by-email/${e}`);
}

export async function getEmployeeByCode(employeeId) {
  return get(`/employees/by-code/${encodeURIComponent(employeeId)}`);
}

export async function getHrStaff() {
  const res = await get('/employees/hr-staff');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function getHodStaff() {
  const res = await get('/employees/hod-staff');
  if (Array.isArray(res)) return res;
  return res.data || [];
}

export async function createEmployee(body) {
  return post('/employees', keysToSnake(body));
}

export async function updateEmployee(id, partial) {
  return patch(`/employees/${encodeURIComponent(id)}`, keysToSnake(partial));
}

export async function deleteEmployee(id) {
  return del(`/employees/${encodeURIComponent(id)}`);
}

export async function listEmployeeContracts(employeeId) {
  const res = await get(`/employees/${encodeURIComponent(employeeId)}/contracts`);
  return res.contracts || [];
}

export async function getContract(contractId) {
  return get(`/contracts/${encodeURIComponent(contractId)}`);
}
