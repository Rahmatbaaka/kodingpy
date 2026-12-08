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

export async function getPublishedProblems({ difficulty = '', tag = '' } = {}) {
  ensureApiUrl();
  try {
    const params = {};
    if (difficulty && difficulty !== 'All') params.difficulty = difficulty;
    if (tag && tag.trim()) params.tag = tag.trim();

    const response = await axios.get(`${API_URL}/api/problems`, {
      params,
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat daftar soal.',
      { cause: error }
    );
  }
}

export async function getProblemBySlug(slug) {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/problems/${slug}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat detail soal.',
      { cause: error }
    );
  }
}

export async function runSampleCode({ problem_id, source_code }) {
  ensureApiUrl();
  try {
    const response = await axios.post(
      `${API_URL}/api/submissions/run`,
      { problem_id, source_code },
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal menjalankan sample test case.',
      { cause: error }
    );
  }
}

export async function submitSolution({ problem_id, source_code, event_id = null }) {
  ensureApiUrl();
  try {
    const response = await axios.post(
      `${API_URL}/api/submissions`,
      { problem_id, source_code, event_id },
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal mengirim solusi.',
      { cause: error }
    );
  }
}

export async function getMyProblems() {
  ensureApiUrl();
  try {
    const response = await axios.get(`${API_URL}/api/my-problems`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memuat daftar soal Anda.',
      { cause: error }
    );
  }
}

export async function createMyProblem(payload) {
  ensureApiUrl();
  try {
    const response = await axios.post(`${API_URL}/api/my-problems`, payload, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal membuat soal baru.',
      { cause: error }
    );
  }
}

export async function updateMyProblem(problemId, payload) {
  ensureApiUrl();
  try {
    const response = await axios.put(
      `${API_URL}/api/my-problems/${problemId}`,
      payload,
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal memperbarui soal.',
      { cause: error }
    );
  }
}

export async function deleteMyProblem(problemId) {
  ensureApiUrl();
  try {
    const response = await axios.delete(
      `${API_URL}/api/my-problems/${problemId}`,
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error?.response?.data?.message || 'Gagal menghapus soal.',
      { cause: error }
    );
  }
}
