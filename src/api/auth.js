import { ApiError, get, post } from './client';
import { clearAuthState, setFirstLogin, setFirstLoginEmail, setToken } from './token';

/** Firebase-compatible user for AuthContext and screens using .uid / .email */
export function mapSessionUser(user) {
  if (!user) return null;
  const id = user.id || user.uid;
  return {
    uid: id,
    email: user.email || null,
    displayName: user.displayName || user.display_name || '',
    emailVerified: user.emailVerified ?? false,
  };
}

function applyAuthResponse(res) {
  if (!res) return { user: null, employee: null };
  const token = res.token;
  if (token) setToken(token);
  setFirstLogin(false);
  setFirstLoginEmail('');
  return {
    user: mapSessionUser(res.user),
    employee: res.employee || null,
  };
}

export async function loginApi({ email, password }) {
  const res = await post(
    '/auth/login',
    { email, password },
    { skipAuth: true }
  );
  return applyAuthResponse(res);
}

export async function registerHrAccount(form) {
  const body = {
    email: form.email,
    password: form.password,
    password_confirmation: form.confirmPassword || form.password,
    first_name: form.firstName,
    last_name: form.lastName,
    phone: form.phone,
    department: form.department,
    position: form.position,
    employee_id: form.employeeId,
    date_of_birth: form.dateOfBirth || undefined,
    gender: form.gender || undefined,
    address: form.address || undefined,
    emergency_contact: form.emergencyContact || undefined,
    emergency_phone: form.emergencyPhone || undefined,
  };
  const res = await post('/auth/register', body, { skipAuth: true });
  return applyAuthResponse(res);
}

/** Generic signup (Register.js) — minimal profile; backend may require these or ignore extras */
export async function registerSimpleAccount({ email, password }) {
  const local = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'user';
  const body = {
    email,
    password,
    password_confirmation: password,
    first_name: 'User',
    last_name: local,
    phone: '0000000000',
    department: 'General',
    position: 'Staff',
    employee_id: `REG-${Date.now()}`,
  };
  const res = await post('/auth/register', body, { skipAuth: true });
  return applyAuthResponse(res);
}

export async function fetchCurrentSession() {
  const res = await get('/auth/user');
  if (!res) return { user: null, employee: null };
  const inner = res.data !== undefined ? res.data : res;
  const user = inner.user || inner;
  const employee = inner.employee !== undefined ? inner.employee : null;
  return {
    user: mapSessionUser(user),
    employee: employee || null,
  };
}

export async function logoutApi() {
  try {
    await post('/auth/logout', {});
  } catch (error) {
    // 401 here means token already expired/revoked; treat as logged out.
    if (!(error instanceof ApiError && error.status === 401)) {
      throw error;
    }
  } finally {
    clearAuthState();
  }
}

export async function forgotPasswordApi(email) {
  return post('/auth/forgot-password', { email }, { skipAuth: true });
}

export async function resetPasswordWithCodeApi({ email, code, password, passwordConfirmation }) {
  return post('/auth/reset-password', {
    email,
    code,
    password,
    password_confirmation: passwordConfirmation || password,
  }, { skipAuth: true });
}

export async function changePasswordApi({ currentPassword, newPassword, newPasswordConfirmation }) {
  return post('/auth/change-password', {
    current_password: currentPassword,
    new_password: newPassword,
    new_password_confirmation: newPasswordConfirmation || newPassword,
  });
}

/**
 * First-login flow:
 * 1) Check if user is first-login and trigger OTP email when true
 * 2) Verify OTP
 * 3) Set password and complete onboarding
 */
export async function startFirstLoginApi(email, resend = false) {
  return post('/auth/first-login/start', { email, resend }, { skipAuth: true });
}

export async function verifyFirstLoginCodeApi({ email, code }) {
  return post(
    '/auth/first-login/verify',
    { email, code },
    { skipAuth: true }
  );
}

export async function setFirstLoginPasswordApi({
  email,
  code,
  password,
  passwordConfirmation,
  verificationToken,
}) {
  return post(
    '/auth/first-login/set-password',
    {
      email,
      code,
      password,
      password_confirmation: passwordConfirmation || password,
      verification_token: verificationToken || undefined,
    },
    { skipAuth: true }
  );
}

export async function getSignInMethods(email) {
  const q = encodeURIComponent(email);
  const res = await get(`/auth/sign-in-methods?email=${q}`, { skipAuth: true });
  return {
    hasPasswordProvider: res.hasPasswordProvider ?? res.has_password_provider ?? false,
    email: res.email || email,
  };
}

/**
 * Create auth user with default password for an existing employee profile (replaces Firebase signUp).
 */
export async function provisionEmployeeAuth(employee) {
  const body = {
    email: employee.email,
    password: 'password',
    password_confirmation: 'password',
    first_name: employee.firstName,
    last_name: employee.lastName,
    phone: employee.phone || '0000000000',
    department: employee.department || 'General',
    position: employee.position || 'Employee',
    employee_id: employee.employeeId || `EMP-${employee.id}`,
  };
  const res = await post('/auth/register', body, { skipAuth: true });
  return applyAuthResponse(res);
}
