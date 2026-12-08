import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertIcon,
  BookOpenIcon,
  TerminalIcon,
} from '../components/SketchIcons';
import { getAuthSession } from '../services/authService';
import { enrollCourse, getCourseDetail } from '../services/courseService';
import './LmsPages.css';

export default function CourseDetail() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    getCourseDetail(courseId)
      .then((res) => {
        if (!active) return;
        setDetail(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat detail kursus.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  async function handleStartLearning() {
    const { token } = getAuthSession();
    if (!token) {
      navigate('/login');
      return;
    }

    if (detail?.course?.is_enrolled) {
      navigate(`/courses/${courseId}/learn`);
      return;
    }

    setIsEnrolling(true);
    setErrorMessage('');
    try {
      await enrollCourse(courseId);
      navigate(`/courses/${courseId}/learn`);
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal mendaftar ke kursus.');
    } finally {
      setIsEnrolling(false);
    }
  }

  if (isLoading) {
    return (
      <main className="lms-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Silabus Kursus...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage && !detail) {
    return (
      <main className="lms-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Kursus Tidak Tersedia</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <Link to="/courses" className="sketch-btn-secondary" style={{ textDecoration: 'none' }}>
            Kembali ke Katalog
          </Link>
        </div>
      </main>
    );
  }

  const course = detail?.course || {};
  const modules = detail?.modules || [];

  return (
    <main className="lms-container">
      <div className="lms-header">
        <div>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span className="level-badge">{course.level}</span>
            {course.is_enrolled && (
              <span className="enrolled-badge">
                Terdaftar ({course.progress_percentage ?? 0}%)
              </span>
            )}
          </div>
          <h1 className="lms-title">{course.title}</h1>
          <p className="lms-subtitle">
            {course.description || 'Silabus pembelajaran Python terstruktur.'}
          </p>
        </div>

        <button
          type="button"
          className="sketch-btn-primary"
          onClick={handleStartLearning}
          disabled={isEnrolling}
        >
          {isEnrolling
            ? 'Mendaftarkan...'
            : course.is_enrolled
              ? 'Lanjutkan Belajar'
              : 'Mulai Belajar'}
        </button>
      </div>

      {errorMessage && (
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <p className="lms-state-text">{errorMessage}</p>
        </div>
      )}

      <section className="syllabus-list" aria-label="Silabus bab">
        {modules.length === 0 ? (
          <div className="sketch-box lms-state-box">
            <BookOpenIcon />
            <h2 className="lms-state-title">Silabus Belum Tersedia</h2>
            <p className="lms-state-text">
              Belum ada bab yang ditambahkan pada kursus ini.
            </p>
          </div>
        ) : (
          modules.map((mod) => (
            <article key={mod.module_id} className="sketch-box syllabus-module">
              <div className="syllabus-module-head">
                <h2 className="panel-title">
                  Bab {mod.order_index}: {mod.title}
                </h2>
                <span className="level-badge">
                  {(mod.contents_preview || []).length} Materi •{' '}
                  {(mod.module_problems || []).length} Latihan
                </span>
              </div>

              {(mod.contents_preview || []).length > 0 && (
                <ul className="syllabus-items">
                  {mod.contents_preview.map((item) => (
                    <li key={item.content_id} className="syllabus-item">
                      <BookOpenIcon />
                      <span>
                        {item.title} ({item.type === 'video' ? 'Video' : 'Teks'})
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {(mod.module_problems || []).length > 0 && (
                <div className="syllabus-item">
                  <TerminalIcon />
                  <span>
                    {(mod.module_problems || []).length} soal latihan modul
                  </span>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </main>
  );
}
