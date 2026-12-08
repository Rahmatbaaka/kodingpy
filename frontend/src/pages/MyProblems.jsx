import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, TerminalIcon } from '../components/SketchIcons';
import { deleteMyProblem, getMyProblems } from '../services/problemService';
import './ProblemPages.css';

function getStatusBadgeClass(status) {
  if (status === 'PUBLISHED') return 'level-badge status-badge-published';
  if (status === 'PENDING_REVIEW') return 'level-badge status-badge-review';
  if (status === 'ARCHIVED') return 'level-badge status-badge-archived';
  return 'level-badge status-badge-draft';
}

export default function MyProblems() {
  const [problems, setProblems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getMyProblems()
      .then((res) => {
        if (!active) return;
        setProblems(Array.isArray(res?.data) ? res.data : []);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat daftar soal Anda.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleDelete(problemId) {
    try {
      await deleteMyProblem(problemId);
      setProblems((prev) => prev.filter((p) => p.problem_id !== problemId));
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menghapus soal.');
    }
  }

  return (
    <main className="problems-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            <span className="sketch-highlight">Soal</span> Buatan Saya
          </h1>
          <p className="lms-subtitle">
            Kelola draf soal, pantau status review admin, dan baca catatan
            revisi.
          </p>
        </div>

        <Link
          to="/problems/create"
          className="sketch-btn-primary"
          style={{ textDecoration: 'none' }}
        >
          + Buat Soal Baru
        </Link>
      </div>

      {isLoading && (
        <div className="sketch-box lms-state-box" role="status">
          <h2 className="lms-state-title">Memuat Soal Anda...</h2>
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

      {!isLoading && !errorMessage && problems.length === 0 && (
        <div className="sketch-box lms-state-box">
          <TerminalIcon />
          <h2 className="lms-state-title">Belum Ada Soal Buatan Anda</h2>
          <p className="lms-state-text">
            Buat soal pertamamu dan ajukan untuk direview oleh admin.
          </p>
          <Link
            to="/problems/create"
            className="sketch-btn-primary"
            style={{ textDecoration: 'none' }}
          >
            Buat Soal Sekarang
          </Link>
        </div>
      )}

      {!isLoading && !errorMessage && problems.length > 0 && (
        <section className="my-problems-grid" aria-label="Daftar soal buatan saya">
          {problems.map((prob) => (
            <article key={prob.problem_id} className="sketch-box my-problem-card">
              <div className="my-problem-head">
                <div>
                  <h2 className="panel-title">{prob.title}</h2>
                  <div className="stat-label">
                    Slug: {prob.slug} • {prob.difficulty}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className={getStatusBadgeClass(prob.status)}>
                    {prob.status}
                  </span>
                  <Link
                    to={`/problems/${prob.slug}/edit`}
                    className="sketch-btn-secondary"
                    style={{
                      textDecoration: 'none',
                      fontSize: '0.9rem',
                      padding: '0.3rem 0.85rem',
                    }}
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="sketch-btn-secondary"
                    style={{ fontSize: '0.9rem', padding: '0.3rem 0.85rem' }}
                    onClick={() => handleDelete(prob.problem_id)}
                  >
                    Hapus
                  </button>
                </div>
              </div>

              {prob.feedback_notes && (
                <div className="feedback-note-box">
                  <strong>Catatan Revisi Admin ({prob.review_status}):</strong>{' '}
                  {prob.feedback_notes}
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
