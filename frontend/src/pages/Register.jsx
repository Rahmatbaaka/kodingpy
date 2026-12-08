import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertIcon,
  CheckCircleIcon,
  EyeIcon,
  SketchArrowNote,
  TrophyIcon,
} from '../components/SketchIcons';
import { registerUser, saveAuthSession } from '../services/authService';
import './AuthPages.css';

export default function Register() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedUsername || !trimmedEmail || !password) {
      setErrorMessage('Username, email, dan kata sandi wajib diisi.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await registerUser({
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });

      const token = result?.data?.token;
      const user = result?.data?.user;
      saveAuthSession({ token, role: 'user', profile: user });

      setSuccessMessage(
        result?.message || 'Registrasi berhasil! Rating awal 1200 telah aktif.'
      );
      navigate('/leaderboard');
    } catch (error) {
      setErrorMessage(
        error?.message || 'Gagal mendaftar. Silakan periksa data Anda.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-page-main">
      <section className="auth-side-info" aria-labelledby="register-side-title">
        <span className="auth-side-badge">Buat Akun Baru</span>
        <h1 id="register-side-title" className="auth-side-title">
          Mulai Belajar <span className="sketch-highlight">Python</span> Hari Ini
        </h1>
        <p className="auth-side-desc">
          Daftarkan akunmu untuk mengakses kursus terstruktur, menyelesaikan
          tantangan algoritma, dan masuk ke papan peringkat global.
        </p>

        <ul className="auth-side-points">
          <li className="auth-side-point">
            <span className="auth-point-icon">
              <TrophyIcon />
            </span>
            <span>Otomatis mendapatkan rating awal 1200</span>
          </li>
          <li className="auth-side-point">
            <span className="auth-point-icon">
              <CheckCircleIcon />
            </span>
            <span>Gratis akses modul dasar dan latihan soal</span>
          </li>
        </ul>
      </section>

      <section className="auth-column" aria-labelledby="register-heading">
        <div className="arrow-callout">
          <span className="arrow-callout-text">Isi biodata singkat!</span>
          <SketchArrowNote />
        </div>

        <div className="sketch-box auth-card">
          <h2 id="register-heading" className="auth-heading">
            Daftar Akun kodingPy
          </h2>
          <p className="auth-subtext">
            Gunakan username unik yang akan tampil di leaderboard.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="reg-username" className="form-label">
                Username
              </label>
              <input
                id="reg-username"
                type="text"
                className="sketch-input form-input-full"
                placeholder="contoh: raka_py"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                disabled={isLoading}
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-email" className="form-label">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                className="sketch-input form-input-full"
                placeholder="nama@kampus.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={isLoading}
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-password" className="form-label">
                Kata Sandi
              </label>
              <div className="password-wrap">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="sketch-input form-input-full"
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan kata sandi'
                      : 'Tampilkan kata sandi'
                  }
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="auth-alert auth-alert-error" role="alert">
                <AlertIcon />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="auth-alert auth-alert-success" role="status">
                <CheckCircleIcon />
                <span>{successMessage}</span>
              </div>
            )}

            <button
              type="submit"
              className="sketch-btn-primary auth-submit-btn"
              disabled={isLoading}
            >
              {isLoading ? 'Mendaftarkan...' : 'Daftar & Mulai Belajar'}
            </button>
          </form>

          <div className="auth-footer-note">
            <span>
              Sudah punya akun?{' '}
              <Link to="/login" className="auth-inline-link">
                Masuk di sini
              </Link>
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
