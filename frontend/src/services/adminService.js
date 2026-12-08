import axios from 'axios';
import { getAuthSession } from './authService';

const API_URL = import.meta.env.VITE_API_URL;

function getHeaders() {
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

async function handleRequest(fn, fallbackMessage) {
  ensureApiUrl();
  try {
    const res = await fn();
    return res.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || fallbackMessage, {
      cause: error,
    });
  }
}

// Dashboard
export const getAdminDashboard = () =>
  handleRequest(
    () => axios.get(`${API_URL}/api/admin/dashboard`, { headers: getHeaders() }),
    'Gagal memuat statistik admin.'
  );

// Courses & Modules & Contents & Module Problems
export const getAdminCourses = () =>
  handleRequest(
    () => axios.get(`${API_URL}/api/admin/courses`, { headers: getHeaders() }),
    'Gagal memuat daftar kursus.'
  );

export const createAdminCourse = (payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/courses`, payload, {
        headers: getHeaders(),
      }),
    'Gagal membuat kursus.'
  );

export const deleteAdminCourse = (courseId) =>
  handleRequest(
    () =>
      axios.delete(`${API_URL}/api/admin/courses/${courseId}`, {
        headers: getHeaders(),
      }),
    'Gagal menghapus kursus.'
  );

export const getCourseModules = (courseId) =>
  handleRequest(
    () =>
      axios.get(`${API_URL}/api/admin/courses/${courseId}/modules`, {
        headers: getHeaders(),
      }),
    'Gagal memuat modul kursus.'
  );

export const createCourseModule = (courseId, payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/courses/${courseId}/modules`, payload, {
        headers: getHeaders(),
      }),
    'Gagal menambah modul.'
  );

export const updateCourseModule = (courseId, moduleId, payload) =>
  handleRequest(
    () =>
      axios.put(
        `${API_URL}/api/admin/courses/${courseId}/modules/${moduleId}`,
        payload,
        { headers: getHeaders() }
      ),
    'Gagal memperbarui urutan modul.'
  );

export const deleteCourseModule = (courseId, moduleId) =>
  handleRequest(
    () =>
      axios.delete(
        `${API_URL}/api/admin/courses/${courseId}/modules/${moduleId}`,
        { headers: getHeaders() }
      ),
    'Gagal menghapus modul.'
  );

export const getModuleContents = (moduleId) =>
  handleRequest(
    () =>
      axios.get(`${API_URL}/api/admin/modules/${moduleId}/contents`, {
        headers: getHeaders(),
      }),
    'Gagal memuat konten modul.'
  );

export const createModuleContent = (moduleId, payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/modules/${moduleId}/contents`, payload, {
        headers: getHeaders(),
      }),
    'Gagal menambah konten.'
  );

export const deleteModuleContent = (moduleId, contentId) =>
  handleRequest(
    () =>
      axios.delete(
        `${API_URL}/api/admin/modules/${moduleId}/contents/${contentId}`,
        { headers: getHeaders() }
      ),
    'Gagal menghapus konten.'
  );

export const getModuleProblems = (moduleId) =>
  handleRequest(
    () =>
      axios.get(`${API_URL}/api/admin/modules/${moduleId}/problems`, {
        headers: getHeaders(),
      }),
    'Gagal memuat soal modul.'
  );

export const addModuleProblem = (moduleId, payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/modules/${moduleId}/problems`, payload, {
        headers: getHeaders(),
      }),
    'Gagal menautkan soal ke modul.'
  );

export const deleteModuleProblem = (moduleId, problemId) =>
  handleRequest(
    () =>
      axios.delete(
        `${API_URL}/api/admin/modules/${moduleId}/problems/${problemId}`,
        { headers: getHeaders() }
      ),
    'Gagal melepas soal dari modul.'
  );

// Reviews
export const getPendingReviews = () =>
  handleRequest(
    () => axios.get(`${API_URL}/api/admin/reviews`, { headers: getHeaders() }),
    'Gagal memuat antrean review.'
  );

export const getReviewDetail = (problemId) =>
  handleRequest(
    () =>
      axios.get(`${API_URL}/api/admin/reviews/${problemId}`, {
        headers: getHeaders(),
      }),
    'Gagal memuat detail review soal.'
  );

export const submitProblemReview = (problemId, payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/reviews/${problemId}`, payload, {
        headers: getHeaders(),
      }),
    'Gagal menyimpan keputusan review.'
  );

export const testRunReviewProblem = (problemId, source_code) =>
  handleRequest(
    () =>
      axios.post(
        `${API_URL}/api/admin/reviews/${problemId}/test-run`,
        { source_code },
        { headers: getHeaders() }
      ),
    'Gagal menjalankan uji coba kode.'
  );

// Events
export const getAdminEvents = () =>
  handleRequest(
    () => axios.get(`${API_URL}/api/admin/events`, { headers: getHeaders() }),
    'Gagal memuat daftar event.'
  );

export const createAdminEvent = (payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/events`, payload, {
        headers: getHeaders(),
      }),
    'Gagal membuat event.'
  );

export const deleteAdminEvent = (eventId) =>
  handleRequest(
    () =>
      axios.delete(`${API_URL}/api/admin/events/${eventId}`, {
        headers: getHeaders(),
      }),
    'Gagal menghapus event.'
  );

export const getAdminEventProblems = (eventId) =>
  handleRequest(
    () =>
      axios.get(`${API_URL}/api/admin/events/${eventId}/problems`, {
        headers: getHeaders(),
      }),
    'Gagal memuat soal event.'
  );

export const addAdminEventProblem = (eventId, payload) =>
  handleRequest(
    () =>
      axios.post(`${API_URL}/api/admin/events/${eventId}/problems`, payload, {
        headers: getHeaders(),
      }),
    'Gagal menambah soal ke event.'
  );

export const deleteAdminEventProblem = (eventId, problemId) =>
  handleRequest(
    () =>
      axios.delete(
        `${API_URL}/api/admin/events/${eventId}/problems/${problemId}`,
        { headers: getHeaders() }
      ),
    'Gagal menghapus soal dari event.'
  );

export const finalizeEventRating = (eventId) =>
  handleRequest(
    () =>
      axios.post(
        `${API_URL}/api/admin/events/${eventId}/finalize-rating`,
        {},
        { headers: getHeaders() }
      ),
    'Gagal memfinalisasi rating event.'
  );
