import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  clearAuthSession,
  getAuthSession,
} from '../services/authService';
import {
  CodeBracketIcon,
  LogOutIcon,
  MenuIcon,
  ShieldIcon,
} from './SketchIcons';
import './Navbar.css';

export default function Navbar() {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => getAuthSession());
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const syncSession = () => {
      setSession(getAuthSession());
    };

    window.addEventListener('kodingpy-auth-change', syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener('kodingpy-auth-change', syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  function handleLogout() {
    clearAuthSession();
    setMenuOpen(false);
    navigate('/');
  }

  const isAuthenticated = Boolean(session.token);
  const isAdmin = isAuthenticated && session.role === 'admin';
  const displayName =
    session.profile?.username ||
    session.profile?.email ||
    (isAdmin ? 'Admin' : 'Pengguna');

  const navClass = ({ isActive }) =>
    isActive ? 'navbar-link navbar-link-active' : 'navbar-link';

  return (
    <header className="kodingpy-navbar-wrap">
      <div className="kodingpy-navbar">
        <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
          <span className="navbar-brand-badge">
            <CodeBracketIcon />
          </span>
          <span className="navbar-brand-text">kodingPy</span>
        </Link>

        <button
          type="button"
          className="sketch-btn-secondary navbar-menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigasi"
        >
          <MenuIcon open={menuOpen} />
        </button>

        <div className={`navbar-links-group ${menuOpen ? 'is-open' : ''}`}>
          <nav className="navbar-nav-list" aria-label="Navigasi utama">
            <NavLink to="/" end className={navClass} onClick={() => setMenuOpen(false)}>
              Beranda
            </NavLink>
            <NavLink
              to="/courses"
              className={navClass}
              onClick={() => setMenuOpen(false)}
            >
              Kursus
            </NavLink>
            <NavLink
              to="/problems"
              className={navClass}
              onClick={() => setMenuOpen(false)}
            >
              Soal
            </NavLink>
            <NavLink
              to="/events"
              className={navClass}
              onClick={() => setMenuOpen(false)}
            >
              Kontes
            </NavLink>
            <NavLink
              to="/leaderboard"
              className={navClass}
              onClick={() => setMenuOpen(false)}
            >
              Leaderboard
            </NavLink>
            {isAuthenticated && !isAdmin && (
              <NavLink
                to="/dashboard"
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin/dashboard"
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                Panel Admin
              </NavLink>
            )}
          </nav>

          <div className="navbar-actions">
            {!isAuthenticated && (
              <>
                <Link
                  to="/login"
                  className="sketch-btn-secondary navbar-action-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className="sketch-btn-primary navbar-action-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Daftar
                </Link>
              </>
            )}

            {isAuthenticated && (
              <>
                <span className="navbar-role-pill">
                  {isAdmin && <ShieldIcon />}
                  <span className="navbar-role-tag">
                    {isAdmin
                      ? `Admin${session.profile?.admin_level ? ` (${session.profile.admin_level})` : ''}`
                      : 'User'}
                  </span>
                  <span>{displayName}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="sketch-btn-secondary navbar-logout-btn"
                >
                  <LogOutIcon />
                  <span>Keluar</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
