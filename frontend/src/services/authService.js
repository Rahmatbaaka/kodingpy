import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

export const TOKEN_KEY = 'kodingpy_token';
export const ROLE_KEY = 'kodingpy_role';
export const USER_KEY = 'kodingpy_user';

const apiClient = axios.create({
  baseURL: API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

function ensureApiUrl() {
  if (!API_URL) {
    throw new Error(
      'Konfigurasi VITE_API_URL belum diatur. Periksa file .env frontend.'
    );
  }
}

export function saveAuthSession({ token, role, profile }) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  if (role) {
    localStorage.setItem(ROLE_KEY, role);
  }
  if (profile) {
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
  }
  window.dispatchEvent(new Event('kodingpy-auth-change'));
}

export function getAuthSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const role = localStorage.getItem(ROLE_KEY);
  const rawProfile = localStorage.getItem(USER_KEY);
  let profile = null;

  if (rawProfile) {
    try {
      profile = JSON.parse(rawProfile);
    } catch {
      profile = null;
    }
  }

  return { token, role, profile };
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('kodingpy-auth-change'));
}

export async function loginUser({ email, password }) {
  ensureApiUrl();
  try {
    const response = await apiClient.post('/api/auth/login', {
      email,
      password,
    });
    return response.data;
  } catch (error) {
    const backendMessage = error?.response?.data?.message;
    throw new Error(
      backendMessage || 'Gagal masuk. Periksa kembali email dan kata sandi.',
      { cause: error }
    );
  }
}

export async function registerUser({ username, email, password }) {
  ensureApiUrl();
  try {
    const response = await apiClient.post('/api/auth/register', {
      username,
      email,
      password,
    });
    return response.data;
  } catch (error) {
    const backendMessage = error?.response?.data?.message;
    throw new Error(
      backendMessage || 'Gagal mendaftar. Silakan coba beberapa saat lagi.',
      { cause: error }
    );
  }
}

export async function loginAdmin({ email, password }) {
  ensureApiUrl();
  try {
    const response = await apiClient.post('/api/auth/admin/login', {
      email,
      password,
    });
    return response.data;
  } catch (error) {
    const backendMessage = error?.response?.data?.message;
    throw new Error(
      backendMessage || 'Gagal masuk sebagai admin. Periksa kredensial Anda.',
      { cause: error }
    );
  }
}
