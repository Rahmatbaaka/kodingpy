import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, TrophyIcon } from '../components/SketchIcons';
import { getLeaderboard } from '../services/leaderboardService';
import './Leaderboard.css';

export default function Leaderboard() {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    getLeaderboard(50)
      .then((result) => {
        if (!active) return;
        setUsers(Array.isArray(result?.data) ? result.data : []);
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(
          error?.message || 'Gagal memuat leaderboard dari server.'
        );
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function handleRetry() {
    setIsLoading(true);
    setErrorMessage('');
    setReloadKey((prev) => prev + 1);
  }

  return (
    <main className="leaderboard-container">
      <div className="leaderboard-header">
        <div>
          <h1 className="leaderboard-title">
            <span className="sketch-highlight">Leaderboard</span> Global
          </h1>
          <p className="leaderboard-subtitle">
            Peringkat peserta kodingPy diurutkan berdasarkan rating tertinggi.
          </p>
        </div>

        <span className="leaderboard-count-badge">
          <TrophyIcon />
          <span>{users.length} Peserta Terdaftar</span>
        </span>
      </div>

      {isLoading && (
        <div className="sketch-box leaderboard-state-box" role="status">
          <h2 className="leaderboard-state-title">Memuat Peringkat...</h2>
          <p className="leaderboard-state-text">
            Sedang mengambil daftar rating terbaru dari server.
          </p>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="sketch-box leaderboard-state-box" role="alert">
          <AlertIcon />
          <h2 className="leaderboard-state-title">Gagal Memuat Data</h2>
          <p className="leaderboard-state-text">{errorMessage}</p>
          <button
            type="button"
            className="sketch-btn-primary"
            onClick={handleRetry}
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && users.length === 0 && (
        <div className="sketch-box leaderboard-state-box">
          <TrophyIcon />
          <h2 className="leaderboard-state-title">Belum Ada Peserta</h2>
          <p className="leaderboard-state-text">
            Jadilah peserta pertama yang mendaftar dan meraih peringkat puncak!
          </p>
          <Link to="/register" className="sketch-btn-primary" style={{ textDecoration: 'none' }}>
            Daftar Sekarang
          </Link>
        </div>
      )}

      {!isLoading && !errorMessage && users.length > 0 && (
        <div className="sketch-box leaderboard-card">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Username</th>
                <th>Rating</th>
                <th>Max Rating</th>
              </tr>
            </thead>
            <tbody>
              {users.map((item, index) => {
                const rank = index + 1;
                return (
                  <tr key={item.user_id || item.username || index}>
                    <td>
                      <span
                        className={
                          rank <= 3 ? 'rank-pill rank-pill-top' : 'rank-pill'
                        }
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="user-name-cell">
                      <span>{item.username}</span>
                      {item.bio && (
                        <span className="user-bio-text">{item.bio}</span>
                      )}
                    </td>
                    <td className="rating-value">{item.rating}</td>
                    <td className="max-rating-value">{item.max_rating}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
