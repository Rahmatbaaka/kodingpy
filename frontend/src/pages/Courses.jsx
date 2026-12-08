import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, BookOpenIcon } from '../components/SketchIcons';
import { getCourses } from '../services/courseService';
import './LmsPages.css';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export default function Courses() {
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getCourses(selectedLevel)
      .then((res) => {
        if (!active) return;
        setCourses(Array.isArray(res?.data) ? res.data : []);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat katalog kursus.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedLevel, reloadKey]);

  function handleSelectLevel(level) {
    setIsLoading(true);
    setErrorMessage('');
    setSelectedLevel(level);
  }

  return (
    <main className="lms-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Katalog <span className="sketch-highlight">Kursus</span> Python
          </h1>
          <p className="lms-subtitle">
            Pilih jalur belajar sesuai tingkat pemahamanmu.
          </p>
        </div>

        <div className="filter-row" role="group" aria-label="Filter level kursus">
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => handleSelectLevel(level)}
              className={
                selectedLevel === level
                  ? 'sketch-btn-primary'
                  : 'sketch-btn-secondary'
              }
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {isLoading && (
        <div className="sketch-box lms-state-box" role="status">
          <h2 className="lms-state-title">Memuat Katalog Kursus...</h2>
        </div>
      )}

      {!isLoading && errorMessage && (
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h2 className="lms-state-title">Gagal Memuat Kursus</h2>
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

      {!isLoading && !errorMessage && courses.length === 0 && (
        <div className="sketch-box lms-state-box">
          <BookOpenIcon />
          <h2 className="lms-state-title">Belum Ada Kursus</h2>
          <p className="lms-state-text">
            Tidak ada kursus yang tersedia untuk filter level {selectedLevel}.
          </p>
        </div>
      )}

      {!isLoading && !errorMessage && courses.length > 0 && (
        <section className="courses-grid" aria-label="Daftar kursus">
          {courses.map((course) => (
            <article
              key={course.course_id}
              className="sketch-box sketch-box-interactive course-card"
            >
              <div>
                <div className="course-card-badges">
                  <span className="level-badge">{course.level}</span>
                  {course.is_enrolled && (
                    <span className="enrolled-badge">
                      Terdaftar ({course.progress_percentage ?? 0}%)
                    </span>
                  )}
                </div>
                <h2 className="course-card-title">{course.title}</h2>
                <p className="course-card-desc">
                  {course.description ||
                    'Materi terstruktur Python lengkap dengan latihan.'}
                </p>
              </div>

              <div>
                <Link
                  to={`/courses/${course.course_id}`}
                  className="sketch-btn-primary"
                  style={{ textDecoration: 'none', display: 'inline-block' }}
                >
                  {course.is_enrolled ? 'Buka Silabus' : 'Lihat Detail'}
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
