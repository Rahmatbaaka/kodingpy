import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertIcon,
  BookOpenIcon,
  TerminalIcon,
} from '../components/SketchIcons';
import { learnCourse } from '../services/courseService';
import './LmsPages.css';

function toYoutubeEmbedUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (url.includes('youtube.com/embed/')) return url;

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const videoId = parsed.pathname.replace('/', '');
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
    }
    const v = parsed.searchParams.get('v');
    if (v) {
      return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return url;
  }
  return url;
}

export default function CourseLearn() {
  const { courseId } = useParams();
  const [data, setData] = useState(null);
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('materi');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    learnCourse(courseId)
      .then((res) => {
        if (!active) return;
        setData(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat materi pembelajaran.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId]);

  if (isLoading) {
    return (
      <main className="lms-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Ruang Belajar...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage) {
    return (
      <main className="lms-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Akses Materi Gagal</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <Link
            to={`/courses/${courseId}`}
            className="sketch-btn-primary"
            style={{ textDecoration: 'none' }}
          >
            Kembali ke Detail Kursus
          </Link>
        </div>
      </main>
    );
  }

  const course = data?.course || {};
  const modules = data?.modules || [];
  const currentModule = modules[activeModuleIndex] || null;

  return (
    <main className="lms-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">{course.title}</h1>
          <p className="lms-subtitle">
            Pilih bab di sidebar untuk membaca materi atau mengerjakan latihan.
          </p>
        </div>
        <Link
          to={`/courses/${courseId}`}
          className="sketch-btn-secondary"
          style={{ textDecoration: 'none' }}
        >
          Lihat Silabus
        </Link>
      </div>

      {modules.length === 0 ? (
        <div className="sketch-box lms-state-box">
          <BookOpenIcon />
          <h2 className="lms-state-title">Belum Ada Bab</h2>
        </div>
      ) : (
        <div className="learn-layout">
          <aside className="sketch-box learn-sidebar" aria-label="Daftar bab">
            <h2 className="panel-title">Daftar Bab</h2>
            {modules.map((mod, idx) => (
              <button
                key={mod.module_id}
                type="button"
                onClick={() => {
                  setActiveModuleIndex(idx);
                  setActiveTab('materi');
                }}
                className={
                  idx === activeModuleIndex
                    ? 'learn-module-btn is-active'
                    : 'learn-module-btn'
                }
              >
                {mod.order_index}. {mod.title}
              </button>
            ))}
          </aside>

          <section className="sketch-box learn-content-area">
            {currentModule && (
              <>
                <div className="learn-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'materi'}
                    onClick={() => setActiveTab('materi')}
                    className={
                      activeTab === 'materi'
                        ? 'sketch-btn-primary'
                        : 'sketch-btn-secondary'
                    }
                  >
                    Materi Bab
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'latihan'}
                    onClick={() => setActiveTab('latihan')}
                    className={
                      activeTab === 'latihan'
                        ? 'sketch-btn-primary'
                        : 'sketch-btn-secondary'
                    }
                  >
                    Latihan Modul ({(currentModule.problems || []).length})
                  </button>
                </div>

                {activeTab === 'materi' && (
                  <>
                    {(currentModule.contents || []).length === 0 ? (
                      <p className="lms-state-text">
                        Belum ada materi pada bab ini.
                      </p>
                    ) : (
                      currentModule.contents.map((item) => (
                        <article key={item.content_id} className="content-block">
                          <h2 className="panel-title">{item.title}</h2>
                          {item.type === 'video' ? (
                            <div className="video-responsive">
                              <iframe
                                src={toYoutubeEmbedUrl(item.body_url)}
                                title={item.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : (
                            <p className="content-text-body">{item.body_url}</p>
                          )}
                        </article>
                      ))
                    )}

                    <div style={{ paddingTop: '0.5rem' }}>
                      <button
                        type="button"
                        className="sketch-btn-primary"
                        onClick={() => setActiveTab('latihan')}
                      >
                        Lanjut ke Latihan Modul →
                      </button>
                    </div>
                  </>
                )}

                {activeTab === 'latihan' && (
                  <div className="submission-list">
                    {(currentModule.problems || []).length === 0 ? (
                      <p className="lms-state-text">
                        Belum ada soal latihan pada bab ini.
                      </p>
                    ) : (
                      currentModule.problems.map((prob) => (
                        <div key={prob.problem_id} className="submission-row">
                          <div>
                            <strong>{prob.title}</strong>
                            <div className="stat-label">
                              {prob.difficulty} • {prob.time_limit_ms} ms
                            </div>
                          </div>
                          <Link
                            to={`/problems/${prob.slug || prob.problem_id}`}
                            className="sketch-btn-primary"
                            style={{ textDecoration: 'none', fontSize: '0.92rem' }}
                          >
                            <TerminalIcon /> Kerjakan
                          </Link>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
