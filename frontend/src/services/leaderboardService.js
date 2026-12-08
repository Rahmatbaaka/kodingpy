import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

export async function getLeaderboard(limit = 50) {
  if (!API_URL) {
    throw new Error(
      'Konfigurasi VITE_API_URL belum diatur. Periksa file .env frontend.'
    );
  }

  try {
    const response = await axios.get(`${API_URL}/api/leaderboard`, {
      params: { limit },
    });
    return response.data;
  } catch (error) {
    const backendMessage = error?.response?.data?.message;
    throw new Error(
      backendMessage || 'Gagal memuat daftar leaderboard dari server.',
      { cause: error }
    );
  }
}
