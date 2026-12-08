import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertIcon,
  BookOpenIcon,
  ShieldIcon,
  TerminalIcon,
  TrophyIcon,
} from '../../components/SketchIcons';
import { getAdminDashboard } from '../../services/adminService';
import '../LmsPages.css';
import './AdminPages.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminDashboard()
      .then((res) => {
        if (!active) return;
        setStats(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat dashboard admin.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (isLoading) {
    return (
      <main className="admin-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Panel Admin...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="admin-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Gagal Memuat Statistik</h1>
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
      </main>
    );
  }

  return (
    <main className="admin-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Panel Kendali <span className="sketch-highlight">Admin</span>
          </h1>
          <p className="lms-subtitle">
            Kelola materi kursus LMS, kurasi soal peserta, dan jalannya kontes.
          </p>
        </div>
        <span className="enrolled-badge">
          <ShieldIcon /> Administrator
        </span>
      </div>

      <section className="admin-stats-grid" aria-label="Statistik platform">
        <article className="sketch-box stat-card stat-card-accent">
          <span className="stat-label">Total Peserta</span>
          <span className="stat-value">{stats?.total_users ?? 0}</span>
        </article>
        <article className="sketch-box stat-card">
          <span className="stat-label">Total Kursus</span>
          <span className="stat-value">{stats?.total_courses ?? 0}</span>
        </article>
        <article className="sketch-box stat-card">
          <span className="stat-label">Antrean Review Soal</span>
          <span className="stat-value">{stats?.pending_reviews ?? 0}</span>
        </article>
        <article className="sketch-box stat-card">
          <span className="stat-label">Event Aktif</span>
          <span className="stat-value">{stats?.active_events ?? 0}</span>
        </article>
      </section>

      <section className="admin-nav-grid" aria-label="Navigasi cepat admin">
        <article className="sketch-box sketch-box-interactive admin-nav-card">
          <div>
            <div className="bento-icon-circle">
              <BookOpenIcon />
            </div>
            <h2 className="course-card-title">Manajemen Kursus &amp; Modul</h2>
            <p className="course-card-desc">
              Buat kursus baru, atur urutan bab, unggah konten teks atau video,
              dan tautkan soal latihan PUBLISHED.
            </p>
          </div>
          <Link
            to="/admin/courses"
            className="sketch-btn-primary"
            style={{ textDecoration: 'none', width: 'fit-content' }}
          >
            Kelola Kursus →
          </Link>
        </article>

        <article className="sketch-box sketch-box-interactive admin-nav-card">
          <div>
            <div className="bento-icon-circle">
              <TerminalIcon />
            </div>
            <h2 className="course-card-title">Antrean Review Soal</h2>
            <p className="course-card-desc">
              Periksa soal berstatus PENDING_REVIEW, uji kode terhadap hidden
              test case, lalu Approve atau kembalikan untuk revisi.
            </p>
          </div>
          <Link
            to="/admin/reviews"
            className="sketch-btn-primary"
            style={{ textDecoration: 'none', width: 'fit-content' }}
          >
            Buka Antrean ({stats?.pending_reviews ?? 0}) →
          </Link>
        </article>

        <article className="sketch-box sketch-box-interactive admin-nav-card">
          <div>
            <div className="bento-icon-circle">
              <TrophyIcon />
            </div>
            <h2 className="course-card-title">Manajemen Kontes &amp; Rating</h2>
            <p className="course-card-desc">
              Jadwalkan kontes atau ujian kelas, tetapkan soal A/B/C, dan
              finalisasi rating setelah acara selesai.
            </p>
          </div>
          <Link
            to="/admin/events"
            className="sketch-btn-primary"
            style={{ textDecoration: 'none', width: 'fit-content' }}
          >
            Kelola Event →
          </Link>
        </article>
      </section>
    </main>
  );
}
