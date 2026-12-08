import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertIcon,
  CheckCircleIcon,
  TerminalIcon,
} from '../components/SketchIcons';
import { getAuthSession } from '../services/authService';
import { getPublishedProblems } from '../services/problemService';
import './Leaderboard.css';
import './ProblemPages.css';

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];

export default function Problems() {
  const [difficulty, setDifficulty] = useState('All');
  const [tagInput, setTagInput] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [problems, setProblems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const { token, role } = getAuthSession();
  const isUser = Boolean(token) && role !== 'admin';

  useEffect(() => {
    let active = true;
    getPublishedProblems({ difficulty, tag: activeTag })
      .then((res) => {
        if (!active) return;
        setProblems(Array.isArray(res?.data) ? res.data : []);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat daftar soal.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [difficulty, activeTag, reloadKey]);

  function handleDifficultyChange(nextDiff) {
    setIsLoading(true);
    setErrorMessage('');
    setDifficulty(nextDiff);
  }

  function handleTagSearch(e) {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setActiveTag(tagInput.trim().toLowerCase());
  }

  return (
    <main className="problems-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Bank <span className="sketch-highlight">Soal</span> Python
          </h1>
          <p className="lms-subtitle">
            Pilih tantangan algoritmik dan uji solusimu langsung di browser.
          </p>
        </div>

        {isUser && (
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link
              to="/my-problems"
              className="sketch-btn-secondary"
              style={{ textDecoration: 'none' }}
            >
              Soal Saya
            </Link>
            <Link
              to="/problems/create"
              className="sketch-btn-primary"
              style={{ textDecoration: 'none' }}
            >
              + Buat Soal
            </Link>
          </div>
        )}
      </div>

      <div className="problems-toolbar">
        <div className="problems-filters" role="group" aria-label="Filter tingkat kesulitan">
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => handleDifficultyChange(diff)}
              className={
                difficulty === diff
                  ? 'sketch-btn-primary'
                  : 'sketch-btn-secondary'
              }
            >
              {diff}
            </button>
          ))}
        </div>

        <form onSubmit={handleTagSearch} className="problems-filters">
          <input
            type="text"
            className="sketch-input tag-filter-input"
            placeholder="Filter tag slug (mis. array)"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
          />
          <button type="submit" className="sketch-btn-secondary">
            Cari Tag
          </button>
        </form>
      </div>

      {isLoading && (
        <div className="sketch-box lms-state-box" role="status">
          <h2 className="lms-state-title">Memuat Daftar Soal...</h2>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h2 className="lms-state-title">Gagal Memuat Soal</h2>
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
          <h2 className="lms-state-title">Belum Ada Soal</h2>
          <p className="lms-state-text">
            Tidak ada soal PUBLISHED yang cocok dengan filter saat ini.
          </p>
        </div>
      )}

      {!isLoading && !errorMessage && problems.length > 0 && (
        <div className="sketch-box leaderboard-card">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Judul Soal</th>
                <th>Difficulty</th>
                <th>Batas</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((prob) => (
                <tr key={prob.problem_id}>
                  <td className="user-name-cell">{prob.title}</td>
                  <td>
                    <span className="level-badge">{prob.difficulty}</span>
                  </td>
                  <td>
                    {prob.time_limit_ms} ms / {prob.memory_limit_mb} MB
                  </td>
                  <td>
                    {prob.is_accepted ? (
                      <span className="accepted-badge">
                        <CheckCircleIcon />
                        <span>Accepted</span>
                      </span>
                    ) : (
                      <span className="stat-label">Belum Selesai</span>
                    )}
                  </td>
                  <td>
                    <Link
                      to={`/problems/${prob.slug}`}
                      className="sketch-btn-primary"
                      style={{
                        textDecoration: 'none',
                        display: 'inline-block',
                        fontSize: '0.9rem',
                        padding: '0.35rem 0.9rem',
                      }}
                    >
                      Kerjakan
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
