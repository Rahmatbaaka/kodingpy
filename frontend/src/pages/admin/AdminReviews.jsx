import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, TerminalIcon } from '../../components/SketchIcons';
import { getPendingReviews } from '../../services/adminService';
import '../LmsPages.css';
import '../ProblemPages.css';
import './AdminPages.css';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getPendingReviews()
      .then((res) => {
        if (!active) return;
        setReviews(Array.isArray(res?.data) ? res.data : []);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat antrean review.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <main className="admin-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Antrean <span className="sketch-highlight">Review</span> Soal
          </h1>
          <p className="lms-subtitle">
            Daftar soal berstatus PENDING_REVIEW yang menunggu persetujuan
            admin.
          </p>
        </div>
        <Link
          to="/admin/dashboard"
          className="sketch-btn-secondary"
          style={{ textDecoration: 'none' }}
        >
          ← Dashboard Admin
        </Link>
      </div>

      {isLoading && (
        <div className="sketch-box lms-state-box" role="status">
          <h2 className="lms-state-title">Memuat Antrean Review...</h2>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h2 className="lms-state-title">Gagal Memuat Data</h2>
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

      {!isLoading && !errorMessage && reviews.length === 0 && (
        <div className="sketch-box lms-state-box">
          <TerminalIcon />
          <h2 className="lms-state-title">Antrean Review Kosong</h2>
          <p className="lms-state-text">
            Tidak ada soal yang sedang menunggu review saat ini.
          </p>
        </div>
      )}

      {!isLoading && !errorMessage && reviews.length > 0 && (
        <section className="my-problems-grid" aria-label="Antrean soal">
          {reviews.map((prob) => (
            <article key={prob.problem_id} className="sketch-box my-problem-card">
              <div className="my-problem-head">
                <div>
                  <h2 className="panel-title">{prob.title}</h2>
                  <div className="stat-label">
                    Penulis: {prob.author_username} • {prob.difficulty} •{' '}
                    {(prob.test_cases || []).length} test cases
                  </div>
                </div>

                <Link
                  to={`/admin/reviews/${prob.problem_id}`}
                  className="sketch-btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  Inspeksi Soal →
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
