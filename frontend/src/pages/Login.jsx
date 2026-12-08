import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertIcon,
  CheckCircleIcon,
  EyeIcon,
  SketchArrowNote,
  TerminalIcon,
} from '../components/SketchIcons';
import { loginUser, saveAuthSession } from '../services/authService';
import './AuthPages.css';

export default function Login() {
  const navigate = useNavigate();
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

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Email dan kata sandi tidak boleh kosong.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await loginUser({ email: trimmedEmail, password });
      const token = result?.data?.token;
      const user = result?.data?.user;

      saveAuthSession({ token, role: 'user', profile: user });
      setSuccessMessage(result?.message || 'Login berhasil. Mengalihkan...');
      navigate('/leaderboard');
    } catch (error) {
      setErrorMessage(
        error?.message || 'Gagal masuk. Periksa kembali email dan kata sandi.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-page-main">
      <section className="auth-side-info" aria-labelledby="login-side-title">
        <span className="auth-side-badge">Masuk Peserta</span>
        <h1 id="login-side-title" className="auth-side-title">
          Lanjutkan Catatan{' '}
          <span className="sketch-highlight">Python</span> Kamu
        </h1>
        <p className="auth-side-desc">
          Masuk ke akun kodingPy untuk melanjutkan modul LMS, mengirim solusi
          soal pemrograman, dan memantau progres ratingmu.
        </p>

        <ul className="auth-side-points">
          <li className="auth-side-point">
            <span className="auth-point-icon">
              <TerminalIcon />
            </span>
            <span>Eksekusi kode Python langsung di browser</span>
          </li>
          <li className="auth-side-point">
            <span className="auth-point-icon">
              <CheckCircleIcon />
            </span>
            <span>Riwayat submission dan rating tersimpan otomatis</span>
          </li>
        </ul>
      </section>

      <section className="auth-column" aria-labelledby="login-heading">
        <div className="arrow-callout">
          <span className="arrow-callout-text">Mulai di sini!</span>
          <SketchArrowNote />
        </div>

        <div className="sketch-box auth-card">
          <h2 id="login-heading" className="auth-heading">
            Selamat Datang Kembali
          </h2>
          <p className="auth-subtext">
            Masukkan email dan kata sandi akun pesertamu.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="login-email" className="form-label">
                Email
              </label>
              <input
                id="login-email"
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
              <label htmlFor="login-password" className="form-label">
                Kata Sandi
              </label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="sketch-input form-input-full"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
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
              {isLoading ? 'Sedang memproses...' : 'Masuk ke Ruang Belajar'}
            </button>
          </form>

          <div className="auth-footer-note">
            <span>
              Belum punya akun?{' '}
              <Link to="/register" className="auth-inline-link">
                Daftar sekarang
              </Link>
            </span>
            <span>
              Pengelola platform?{' '}
              <Link to="/admin/login" className="auth-inline-link">
                Masuk sebagai Admin
              </Link>
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
