import axios from 'axios';
import { getAuthSession } from './authService';

const API_URL = import.meta.env.VITE_API_URL;

function getAuthHeaders() {
  const { token } = getAuthSession();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function ensureApiUrl() {
  if (!API_URL) {
    throw new Error(
      'Konfigurasi VITE_API_URL belum diatur. Periksa file .env frontend.'
    );
  }
}

export async function getEvents() {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/events`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat daftar kontes.',
      { cause: error }
    );
  }
}

export async function getEventBySlug(slug) {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/events/${slug}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat detail kontes.',
      { cause: error }
    );
  }
}

export async function registerEvent(slug) {
  ensureApiUrl();
  try {
    const response = await axios.post(
      `${API_URL}/api/events/${slug}/register`,
      {},
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal mendaftar ke kontes.',
      { cause: error }
    );
  }
}

export async function getEventStandings(slug) {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/events/${slug}/standings`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat papan skor kontes.',
      { cause: error }
    );
  }
}
