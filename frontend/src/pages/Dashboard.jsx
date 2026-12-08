import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, BookOpenIcon, TrophyIcon } from '../components/SketchIcons';
import { getDashboard } from '../services/courseService';
import './LmsPages.css';

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getDashboard()
      .then((res) => {
        if (!active) return;
        setDashboard(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat dashboard.');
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
    setReloadKey((k) => k + 1);
  }

  if (isLoading) {
    return (
      <main className="lms-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Dashboard...</h1>
          <p className="lms-state-text">
            Mengambil ringkasan rating, kursus aktif, dan jadwal kontes.
          </p>
        </div>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="lms-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Gagal Memuat Dashboard</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <button
            type="button"
            className="sketch-btn-primary"
            onClick={handleRetry}
          >
            Coba Lagi
          </button>
        </div>
      </main>
    );
  }

  const profile = dashboard?.profile || {};
  const activeCourses = dashboard?.active_courses || [];
  const recentSubmissions = dashboard?.recent_submissions || [];
  const upcomingEvents = dashboard?.upcoming_events || [];

  return (
    <main className="lms-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Halo, <span className="sketch-highlight">{profile.username || 'Peserta'}</span>
          </h1>
          <p className="lms-subtitle">
            Ringkasan progres belajar Python dan aktivitas kompetisimu.
          </p>
        </div>
        <Link to="/courses" className="sketch-btn-primary" style={{ textDecoration: 'none' }}>
          Jelajahi Kursus
        </Link>
      </div>

      <section className="dashboard-stats-grid" aria-label="Ringkasan statistik">
        <article className="sketch-box stat-card stat-card-accent">
          <span className="stat-label">Rating Saat Ini</span>
          <span className="stat-value">{profile.rating ?? 1200}</span>
        </article>
        <article className="sketch-box stat-card">
          <span className="stat-label">Max Rating</span>
          <span className="stat-value">{profile.max_rating ?? 1200}</span>
        </article>
        <article className="sketch-box stat-card">
          <span className="stat-label">Kursus Aktif</span>
          <span className="stat-value">{activeCourses.length}</span>
        </article>
      </section>

      <section className="dashboard-bento">
        <div className="sketch-box dashboard-panel">
          <div className="panel-heading-row">
            <h2 className="panel-title">Kursus Aktif</h2>
            <BookOpenIcon />
          </div>

          {activeCourses.length === 0 ? (
            <p className="lms-state-text">
              Belum ada kursus yang diikuti.{' '}
              <Link to="/courses">Pilih kursus pertamamu</Link>.
            </p>
          ) : (
            activeCourses.map((course) => (
              <article key={course.enrollment_id} className="progress-item">
                <div className="progress-item-top">
                  <h3 className="progress-course-title">
                    {course.title || course.course_id}
                  </h3>
                  <span className="level-badge">
                    {course.progress_percentage ?? 0}%
                  </span>
                </div>
                <div className="progress-bar-track" aria-label="Progres kursus">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${course.progress_percentage ?? 0}%` }}
                  />
                </div>
                <div>
                  <Link
                    to={`/courses/${course.course_id}/learn`}
                    className="sketch-btn-secondary"
                    style={{ textDecoration: 'none', display: 'inline-block', fontSize: '0.92rem' }}
                  >
                    Lanjutkan Belajar
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="sketch-box dashboard-panel">
            <div className="panel-heading-row">
              <h2 className="panel-title">5 Submisi Terakhir</h2>
            </div>
            {recentSubmissions.length === 0 ? (
              <p className="lms-state-text">Belum ada riwayat submisi kode.</p>
            ) : (
              <div className="submission-list">
                {recentSubmissions.map((sub) => (
                  <div key={sub.submission_id} className="submission-row">
                    <div>
                      <strong>{sub.problem_id}</strong>
                      <div className="stat-label">
                        {sub.passed_test_cases}/{sub.total_test_cases} test case
                      </div>
                    </div>
                    <span
                      className={
                        sub.status === 'Accepted'
                          ? 'status-pill status-pill-ok'
                          : 'status-pill'
                      }
                    >
                      {sub.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sketch-box dashboard-panel">
            <div className="panel-heading-row">
              <h2 className="panel-title">Jadwal Kontes Terdekat</h2>
              <TrophyIcon />
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="lms-state-text">
                Belum ada kontes terjadwal dalam waktu dekat.
              </p>
            ) : (
              <div className="event-list">
                {upcomingEvents.map((ev) => (
                  <div key={ev.event_id} className="event-row">
                    <div>
                      <strong>{ev.title}</strong>
                      <div className="stat-label">
                        {new Date(ev.start_time).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <span className="level-badge">{ev.scoring_type}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
