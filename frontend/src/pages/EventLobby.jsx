import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, TerminalIcon, TrophyIcon } from '../components/SketchIcons';
import { getAuthSession } from '../services/authService';
import { getEventBySlug, registerEvent } from '../services/eventService';
import './EventPages.css';

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = (n) => String(n).padStart(2, '0');
  if (days > 0) {
    return `${days}h ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export default function EventLobby() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    let active = true;
    getEventBySlug(slug)
      .then((res) => {
        if (!active) return;
        setDetail(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat lobby kontes.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  async function handleRegister() {
    const { token } = getAuthSession();
    if (!token) {
      navigate('/login');
      return;
    }

    setIsRegistering(true);
    setActionMessage('');
    setErrorMessage('');
    try {
      const res = await registerEvent(slug);
      setActionMessage(res?.message || 'Berhasil mendaftar ke kontes.');
      setDetail((prev) =>
        prev
          ? { ...prev, event: { ...prev.event, is_registered: true } }
          : prev
      );
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal mendaftar ke kontes.');
    } finally {
      setIsRegistering(false);
    }
  }

  if (isLoading) {
    return (
      <main className="events-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Lobby Kontes...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage && !detail?.event) {
    return (
      <main className="events-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Kontes Tidak Ditemukan</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <Link
            to="/events"
            className="sketch-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Kembali ke Daftar Kontes
          </Link>
        </div>
      </main>
    );
  }

  const { event, problems = [] } = detail;
  const startMs = new Date(event.start_time).getTime();
  const endMs = new Date(event.end_time).getTime();
  const isUpcoming = nowMs < startMs;
  const isFinished = nowMs > endMs;
  const remainingMs = isUpcoming ? startMs - nowMs : Math.max(0, endMs - nowMs);

  return (
    <main className="events-container">
      <section className="sketch-box lobby-banner">
        <div>
          <div className="event-badges-row" style={{ marginBottom: '0.6rem' }}>
            <span className="event-type-badge">{event.event_type}</span>
            <span className="event-scoring-badge">{event.scoring_type}</span>
            {event.is_rated && <span className="event-rated-badge">Rated</span>}
            {event.is_registered && (
              <span className="enrolled-badge">Terdaftar</span>
            )}
          </div>
          <h1 className="lms-title">{event.title}</h1>
          <p className="lms-subtitle">
            {event.description || 'Lobby resmi kontes pemrograman Python.'}
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
            {!event.is_registered && !isFinished && (
              <button
                type="button"
                className="sketch-btn-primary"
                onClick={handleRegister}
                disabled={isRegistering}
              >
                {isRegistering ? 'Mendaftarkan...' : 'Daftar Kontes'}
              </button>
            )}
            <Link
              to={`/events/${slug}/standings`}
              className="sketch-btn-secondary"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <TrophyIcon />
              <span>Papan Skor</span>
            </Link>
          </div>
        </div>

        <div className="countdown-box" aria-live="polite">
          <span className="countdown-label">
            {isFinished
              ? 'Status Kontes'
              : isUpcoming
                ? 'Mulai Dalam'
                : 'Sisa Waktu Menuju Selesai'}
          </span>
          <span className="countdown-clock">
            {isFinished ? 'Selesai' : formatCountdown(remainingMs)}
          </span>
          <span className="countdown-label">
            Selesai: {new Date(event.end_time).toLocaleString('id-ID')}
          </span>
        </div>
      </section>

      {actionMessage && (
        <div className="verdict-box verdict-box-accepted" role="status">
          {actionMessage}
        </div>
      )}

      {errorMessage && (
        <div className="verdict-box verdict-box-error" role="alert">
          {errorMessage}
        </div>
      )}

      <section aria-labelledby="event-problems-title">
        <div className="lms-header" style={{ marginBottom: '1rem' }}>
          <h2 id="event-problems-title" className="panel-title">
            Daftar Soal Kontes ({problems.length})
          </h2>
        </div>

        {problems.length === 0 ? (
          <div className="sketch-box lms-state-box">
            <TerminalIcon />
            <h3 className="lms-state-title">Belum Ada Soal</h3>
            <p className="lms-state-text">
              Soal kontes akan muncul di sini setelah dipublikasikan oleh panitia.
            </p>
          </div>
        ) : (
          <div className="my-problems-grid">
            {problems.map((ep) => (
              <article
                key={`${ep.event_id}-${ep.problem_id}`}
                className="sketch-box sketch-box-interactive lobby-problem-row"
              >
                <div className="lobby-problem-left">
                  <span className="letter-pill">{ep.problem_letter}</span>
                  <div>
                    <h3 className="progress-course-title">
                      {ep.problem ? ep.problem.title : ep.problem_id}
                    </h3>
                    <div className="stat-label">
                      Maks Skor: {ep.max_score}
                      {ep.problem
                        ? ` • ${ep.problem.difficulty} • ${ep.problem.time_limit_ms} ms`
                        : ''}
                    </div>
                  </div>
                </div>

                <Link
                  to={`/events/${slug}/problem/${ep.problem_letter}`}
                  className="sketch-btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  Kerjakan Soal {ep.problem_letter}
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
