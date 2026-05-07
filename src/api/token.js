const TOKEN_KEY = 'hunyani_auth_token';
const FIRST_LOGIN_KEY = 'hunyani_first_login';
const FIRST_LOGIN_EMAIL_KEY = 'hunyani_first_login_email';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getFirstLogin() {
  try {
    return localStorage.getItem(FIRST_LOGIN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setFirstLogin(value) {
  if (value) localStorage.setItem(FIRST_LOGIN_KEY, 'true');
  else localStorage.removeItem(FIRST_LOGIN_KEY);
}

export function getFirstLoginEmail() {
  try {
    return localStorage.getItem(FIRST_LOGIN_EMAIL_KEY);
  } catch {
    return null;
  }
}

export function setFirstLoginEmail(email) {
  if (email) localStorage.setItem(FIRST_LOGIN_EMAIL_KEY, email);
  else localStorage.removeItem(FIRST_LOGIN_EMAIL_KEY);
}

export function clearAuthState() {
  clearToken();
  setFirstLogin(false);
  setFirstLoginEmail('');
}
