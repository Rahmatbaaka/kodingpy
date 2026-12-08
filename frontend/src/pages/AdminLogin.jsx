import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertIcon,
  CheckCircleIcon,
  EyeIcon,
  ShieldIcon,
} from '../components/SketchIcons';
import { loginAdmin, saveAuthSession } from '../services/authService';
import './AuthPages.css';

export default function AdminLogin() {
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
      setErrorMessage('Email dan kata sandi admin wajib diisi.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await loginAdmin({ email: trimmedEmail, password });
      const token = result?.data?.token;
      const admin = result?.data?.admin;

      saveAuthSession({ token, role: 'admin', profile: admin });
      setSuccessMessage(
        result?.message || 'Login admin berhasil. Mengalihkan...'
      );
      navigate('/admin/dashboard');
    } catch (error) {
      setErrorMessage(
        error?.message || 'Gagal masuk sebagai admin. Periksa kredensial Anda.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-page-main">
      <section className="auth-side-info" aria-labelledby="admin-side-title">
        <span className="auth-side-badge">
          <ShieldIcon />
          <span>Portal Administrator</span>
        </span>
        <h1 id="admin-side-title" className="auth-side-title">
          Panel Kendali <span className="sketch-highlight">Admin</span>
        </h1>
        <p className="auth-side-desc">
          Khusus pengelola kursus, kurator soal, dan penyelenggara event
          kompetisi kodingPy.
        </p>

        <ul className="auth-side-points">
          <li className="auth-side-point">
            <span className="auth-point-icon">
              <ShieldIcon />
            </span>
            <span>Autentikasi JWT terpisah berdasarkan admin_level</span>
          </li>
          <li className="auth-side-point">
            <span className="auth-point-icon">
              <CheckCircleIcon />
            </span>
            <span>Kelola review soal, modul LMS, dan jadwal kontes</span>
          </li>
        </ul>
      </section>

      <section className="auth-column" aria-labelledby="admin-login-heading">
        <div className="sketch-box auth-card">
          <h2 id="admin-login-heading" className="auth-heading">
            Masuk Administrator
          </h2>
          <p className="auth-subtext">
            Gunakan akun admin yang terdaftar pada sistem.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="admin-email" className="form-label">
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                className="sketch-input form-input-full"
                placeholder="admin@kodingpy.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={isLoading}
              />
            </div>

            <div className="form-field">
              <label htmlFor="admin-password" className="form-label">
                Kata Sandi
              </label>
              <div className="password-wrap">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  className="sketch-input form-input-full"
                  placeholder="Masukkan kata sandi admin"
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
              {isLoading ? 'Memverifikasi...' : 'Masuk sebagai Admin'}
            </button>
          </form>

          <div className="auth-footer-note">
            <span>
              Bukan admin?{' '}
              <Link to="/login" className="auth-inline-link">
                Masuk sebagai Peserta
              </Link>
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
