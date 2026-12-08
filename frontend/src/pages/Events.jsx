import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, TrophyIcon } from '../components/SketchIcons';
import { getEvents } from '../services/eventService';
import './EventPages.css';

const TABS = [
  { key: 'ongoing', label: 'Sedang Berlangsung' },
  { key: 'upcoming', label: 'Akan Datang' },
  { key: 'finished', label: 'Selesai' },
];

export default function Events() {
  const [activeTab, setActiveTab] = useState('ongoing');
  const [groups, setGroups] = useState({
    ongoing: [],
    upcoming: [],
    finished: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getEvents()
      .then((res) => {
        if (!active) return;
        const data = res?.data || {};
        setGroups({
          ongoing: Array.isArray(data.ongoing) ? data.ongoing : [],
          upcoming: Array.isArray(data.upcoming) ? data.upcoming : [],
          finished: Array.isArray(data.finished) ? data.finished : [],
        });
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat daftar kontes.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const currentList = groups[activeTab] || [];

  return (
    <main className="events-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Arena <span className="sketch-highlight">Kontes</span> &amp; Ujian
          </h1>
          <p className="lms-subtitle">
            Ikuti kompetisi Python terjadwal, kumpulkan poin, dan raih rating
            tertinggi.
          </p>
        </div>
      </div>

      <div className="events-tabs" role="tablist" aria-label="Kategori acara">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={
              activeTab === tab.key
                ? 'sketch-btn-primary'
                : 'sketch-btn-secondary'
            }
          >
            {tab.label} ({(groups[tab.key] || []).length})
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="sketch-box lms-state-box" role="status">
          <h2 className="lms-state-title">Memuat Daftar Acara...</h2>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h2 className="lms-state-title">Gagal Memuat Acara</h2>
          <p className="lms-state-text">{errorMessage}</p>
          <button
            type="button"
            className="sketch-btn-primary"
            onClick={() => {
              setIsLoading(true);
              setReloadKey((k) => k + 1);
            }}
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!isLoading && !errorMessage && currentList.length === 0 && (
        <div className="sketch-box lms-state-box">
          <TrophyIcon />
          <h2 className="lms-state-title">Belum Ada Acara</h2>
          <p className="lms-state-text">
            Tidak ada acara pada kategori ini saat ini.
          </p>
        </div>
      )}

      {!isLoading && !errorMessage && currentList.length > 0 && (
        <section className="events-grid" aria-label="Daftar acara">
          {currentList.map((ev) => (
            <article
              key={ev.event_id}
              className="sketch-box sketch-box-interactive event-card"
            >
              <div>
                <div className="event-badges-row">
                  <span className="event-type-badge">{ev.event_type}</span>
                  <span className="event-scoring-badge">{ev.scoring_type}</span>
                  {ev.is_rated && (
                    <span className="event-rated-badge">Rated</span>
                  )}
                </div>

                <h2 className="event-card-title">{ev.title}</h2>
                <p className="course-card-desc">
                  {ev.description || 'Kompetisi pemrograman Python kodingPy.'}
                </p>
              </div>

              <div className="event-time-meta">
                <span>
                  Mulai: {new Date(ev.start_time).toLocaleString('id-ID')}
                </span>
                <span>
                  Selesai: {new Date(ev.end_time).toLocaleString('id-ID')}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <Link
                  to={`/events/${ev.slug}`}
                  className="sketch-btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  Masuk Lobby
                </Link>
                <Link
                  to={`/events/${ev.slug}/standings`}
                  className="sketch-btn-secondary"
                  style={{ textDecoration: 'none' }}
                >
                  Papan Skor
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
