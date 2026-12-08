import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertIcon, TrophyIcon } from '../components/SketchIcons';
import { getEventStandings } from '../services/eventService';
import './EventPages.css';
import './Leaderboard.css';

export default function EventStandings() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getEventStandings(slug)
      .then((res) => {
        if (!active) return;
        setData(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat papan skor.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, reloadKey]);

  function handleRefresh() {
    setIsLoading(true);
    setErrorMessage('');
    setReloadKey((k) => k + 1);
  }

  if (isLoading) {
    return (
      <main className="events-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Papan Skor...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage || !data?.event) {
    return (
      <main className="events-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Gagal Memuat Standings</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <button
            type="button"
            className="sketch-btn-primary"
            onClick={handleRefresh}
          >
            Coba Lagi
          </button>
        </div>
      </main>
    );
  }

  const { event, is_frozen = false, standings = [] } = data;

  return (
    <main className="events-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Papan Skor <span className="sketch-highlight">{event.title}</span>
          </h1>
          <p className="lms-subtitle">
            Sistem penilaian: {event.scoring_type} • Tipe: {event.event_type}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="sketch-btn-secondary"
            onClick={handleRefresh}
          >
            Muat Ulang
          </button>
          <Link
            to={`/events/${slug}`}
            className="sketch-btn-primary"
            style={{ textDecoration: 'none' }}
          >
            Kembali ke Lobby
          </Link>
        </div>
      </div>

      {is_frozen && (
        <div className="freeze-banner" role="status">
          <AlertIcon />
          <span>
            Papan skor sedang dibekukan (Freeze Time aktif sejak{' '}
            {new Date(event.freeze_time).toLocaleString('id-ID')}). Submisi
            setelah waktu beku akan ditampilkan setelah kontes berakhir.
          </span>
        </div>
      )}

      {standings.length === 0 ? (
        <div className="sketch-box lms-state-box">
          <TrophyIcon />
          <h2 className="lms-state-title">Belum Ada Peserta Terdaftar</h2>
          <p className="lms-state-text">
            Papan skor akan terisi setelah peserta mendaftar dan mengirim solusi.
          </p>
        </div>
      ) : (
        <div className="sketch-box leaderboard-card">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Peringkat</th>
                <th>Username</th>
                <th>Problems Solved</th>
                <th>Total Score</th>
                <th>Total Penalty</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row, idx) => {
                const rank = idx + 1;
                return (
                  <tr key={row.user_id || idx}>
                    <td>
                      <span
                        className={
                          rank <= 3 ? 'rank-pill rank-pill-top' : 'rank-pill'
                        }
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="user-name-cell">{row.username}</td>
                    <td>{row.problems_solved}</td>
                    <td className="rating-value">{row.total_score}</td>
                    <td className="max-rating-value">{row.total_penalty}</td>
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
