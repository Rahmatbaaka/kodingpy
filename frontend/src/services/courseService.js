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

export async function getDashboard() {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/dashboard`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat ringkasan dashboard.',
      { cause: error }
    );
  }
}

export async function getCourses(level = '') {
  ensureApiUrl();
  try {
    const params = {};
    if (level && level !== 'All') {
      params.level = level;
    }
    const response = await axios.get(`${API_URL}/api/courses`, {
      params,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat katalog kursus.',
      { cause: error }
    );
  }
}

export async function getCourseDetail(courseId) {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/courses/${courseId}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat detail kursus.',
      { cause: error }
    );
  }
}

export async function enrollCourse(courseId) {
  ensureApiUrl();
  try {
    const response = await axios.post(
      `${API_URL}/api/courses/${courseId}/enroll`,
      {},
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal mendaftar ke kursus.',
      { cause: error }
    );
  }
}

export async function learnCourse(courseId) {
  ensureApiUrl();
  try {
    const response = await axios.get(
      `${API_URL}/api/courses/${courseId}/learn`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat materi pembelajaran.',
      { cause: error }
    );
  }
}
