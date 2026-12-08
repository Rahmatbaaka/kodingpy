import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, BookOpenIcon } from '../../components/SketchIcons';
import {
  addModuleProblem,
  createAdminCourse,
  createCourseModule,
  createModuleContent,
  deleteAdminCourse,
  deleteCourseModule,
  deleteModuleContent,
  deleteModuleProblem,
  getAdminCourses,
  getCourseModules,
  getModuleContents,
  getModuleProblems,
  updateCourseModule,
} from '../../services/adminService';
import { getPublishedProblems } from '../../services/problemService';
import '../LmsPages.css';
import './AdminPages.css';

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [modules, setModules] = useState([]);
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [contents, setContents] = useState([]);
  const [moduleProblems, setModuleProblems] = useState([]);
  const [publishedProblems, setPublishedProblems] = useState([]);

  const [courseTitle, setCourseTitle] = useState('');
  const [courseLevel, setCourseLevel] = useState('Beginner');
  const [courseDesc, setCourseDesc] = useState('');

  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleOrder, setModuleOrder] = useState(1);

  const [contentTitle, setContentTitle] = useState('');
  const [contentType, setContentType] = useState('text');
  const [contentBody, setContentBody] = useState('');
  const [contentOrder, setContentOrder] = useState(1);

  const [linkProblemId, setLinkProblemId] = useState('');
  const [linkOrder, setLinkOrder] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getAdminCourses(), getPublishedProblems()])
      .then(([cRes, pRes]) => {
        if (!active) return;
        const cList = Array.isArray(cRes?.data) ? cRes.data : [];
        const pList = Array.isArray(pRes?.data) ? pRes.data : [];
        setCourses(cList);
        setPublishedProblems(pList);
        if (pList.length > 0) setLinkProblemId(pList[0].problem_id);
        if (cList.length > 0) setSelectedCourseId(cList[0].course_id);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat data kursus.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    let active = true;
    getCourseModules(selectedCourseId)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setModules(list);
        setModuleOrder(list.length + 1);
        setSelectedModuleId(list[0]?.module_id || '');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat modul.');
      });
    return () => {
      active = false;
    };
  }, [selectedCourseId]);

  useEffect(() => {
    if (!selectedModuleId) {
      return;
    }
    let active = true;
    Promise.all([
      getModuleContents(selectedModuleId),
      getModuleProblems(selectedModuleId),
    ])
      .then(([cntRes, mpRes]) => {
        if (!active) return;
        const cntList = Array.isArray(cntRes?.data) ? cntRes.data : [];
        const mpList = Array.isArray(mpRes?.data) ? mpRes.data : [];
        setContents(cntList);
        setContentOrder(cntList.length + 1);
        setModuleProblems(mpList);
        setLinkOrder(mpList.length + 1);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat isi modul.');
      });
    return () => {
      active = false;
    };
  }, [selectedModuleId]);

  async function handleCreateCourse(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await createAdminCourse({
        title: courseTitle,
        level: courseLevel,
        description: courseDesc || null,
      });
      const created = res?.data;
      setCourses((prev) => [created, ...prev]);
      setSelectedCourseId(created.course_id);
      setCourseTitle('');
      setCourseDesc('');
      setStatusMessage('Kursus berhasil dibuat.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal membuat kursus.');
    }
  }

  async function handleDeleteCourse(courseId) {
    setErrorMessage('');
    try {
      await deleteAdminCourse(courseId);
      const next = courses.filter((c) => c.course_id !== courseId);
      setCourses(next);
      setSelectedCourseId(next[0]?.course_id || '');
      setStatusMessage('Kursus dihapus.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menghapus kursus.');
    }
  }

  async function handleCreateModule(e) {
    e.preventDefault();
    if (!selectedCourseId) return;
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await createCourseModule(selectedCourseId, {
        title: moduleTitle,
        order_index: Number(moduleOrder) || 1,
      });
      const next = [...modules, res.data].sort(
        (a, b) => a.order_index - b.order_index
      );
      setModules(next);
      setSelectedModuleId(res.data.module_id);
      setModuleTitle('');
      setModuleOrder(next.length + 1);
      setStatusMessage('Bab modul ditambahkan.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menambah modul.');
    }
  }

  async function handleMoveModuleOrder(mod, delta) {
    const newOrder = Math.max(1, mod.order_index + delta);
    try {
      const res = await updateCourseModule(selectedCourseId, mod.module_id, {
        order_index: newOrder,
      });
      const next = modules
        .map((m) => (m.module_id === mod.module_id ? res.data : m))
        .sort((a, b) => a.order_index - b.order_index);
      setModules(next);
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal mengubah urutan modul.');
    }
  }

  async function handleDeleteModule(moduleId) {
    try {
      await deleteCourseModule(selectedCourseId, moduleId);
      const next = modules.filter((m) => m.module_id !== moduleId);
      setModules(next);
      if (selectedModuleId === moduleId) {
        setSelectedModuleId(next[0]?.module_id || '');
        setContents([]);
        setModuleProblems([]);
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menghapus modul.');
    }
  }

  async function handleCreateContent(e) {
    e.preventDefault();
    if (!selectedModuleId) return;
    setErrorMessage('');
    try {
      const res = await createModuleContent(selectedModuleId, {
        title: contentTitle,
        type: contentType,
        body_url: contentBody,
        order_index: Number(contentOrder) || 1,
      });
      const next = [...contents, res.data].sort(
        (a, b) => a.order_index - b.order_index
      );
      setContents(next);
      setContentTitle('');
      setContentBody('');
      setContentOrder(next.length + 1);
      setStatusMessage('Konten berhasil ditambahkan.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menambah konten.');
    }
  }

  async function handleDeleteContent(contentId) {
    try {
      await deleteModuleContent(selectedModuleId, contentId);
      setContents((prev) => prev.filter((c) => c.content_id !== contentId));
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menghapus konten.');
    }
  }

  async function handleLinkProblem(e) {
    e.preventDefault();
    if (!selectedModuleId || !linkProblemId) return;
    setErrorMessage('');
    try {
      await addModuleProblem(selectedModuleId, {
        problem_id: linkProblemId,
        order_index: Number(linkOrder) || 1,
      });
      const refreshed = await getModuleProblems(selectedModuleId);
      const list = Array.isArray(refreshed?.data) ? refreshed.data : [];
      setModuleProblems(list);
      setLinkOrder(list.length + 1);
      setStatusMessage('Soal PUBLISHED berhasil ditautkan ke modul.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menautkan soal.');
    }
  }

  async function handleUnlinkProblem(problemId) {
    try {
      await deleteModuleProblem(selectedModuleId, problemId);
      setModuleProblems((prev) =>
        prev.filter((mp) => mp.problem_id !== problemId)
      );
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal melepas soal.');
    }
  }

  if (isLoading) {
    return (
      <main className="admin-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Manajemen Kursus...</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Kelola <span className="sketch-highlight">Kursus</span> &amp; Modul
          </h1>
          <p className="lms-subtitle">
            Buat kursus, atur bab (modules), konten teks/video, dan tautkan soal
            PUBLISHED.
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

      {errorMessage && (
        <div className="verdict-box verdict-box-error" role="alert">
          <AlertIcon /> <span>{errorMessage}</span>
        </div>
      )}
      {statusMessage && (
        <div className="verdict-box verdict-box-accepted" role="status">
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="admin-split">
        <aside className="sketch-box admin-panel">
          <h2 className="panel-title">Daftar Kursus</h2>
          <form className="admin-inline-form" onSubmit={handleCreateCourse}>
            <strong>+ Kursus Baru</strong>
            <input
              type="text"
              className="sketch-input"
              placeholder="Judul kursus"
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              required
            />
            <select
              className="sketch-input"
              value={courseLevel}
              onChange={(e) => setCourseLevel(e.target.value)}
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <textarea
              rows={2}
              className="sketch-input"
              placeholder="Deskripsi singkat"
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
            />
            <button type="submit" className="sketch-btn-primary admin-btn-sm">
              Simpan Kursus
            </button>
          </form>

          {courses.map((c) => (
            <div
              key={c.course_id}
              className={
                c.course_id === selectedCourseId
                  ? 'admin-list-item is-selected'
                  : 'admin-list-item'
              }
            >
              <button
                type="button"
                onClick={() => setSelectedCourseId(c.course_id)}
                style={{
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: 0,
                  flex: 1,
                }}
              >
                <strong>{c.title}</strong>
                <div className="stat-label">{c.level}</div>
              </button>
              <button
                type="button"
                className="sketch-btn-secondary admin-btn-sm"
                onClick={() => handleDeleteCourse(c.course_id)}
              >
                Hapus
              </button>
            </div>
          ))}
        </aside>

        <section className="sketch-box admin-panel">
          <div className="panel-heading-row">
            <h2 className="panel-title">Bab (Modules) &amp; Konten</h2>
            <BookOpenIcon />
          </div>

          {!selectedCourseId ? (
            <p className="lms-state-text">
              Pilih atau buat kursus terlebih dahulu.
            </p>
          ) : (
            <>
              <form className="admin-inline-form" onSubmit={handleCreateModule}>
                <strong>+ Tambah Bab Baru</strong>
                <div className="form-grid-2">
                  <input
                    type="text"
                    className="sketch-input"
                    placeholder="Judul bab"
                    value={moduleTitle}
                    onChange={(e) => setModuleTitle(e.target.value)}
                    required
                  />
                  <input
                    type="number"
                    min={1}
                    className="sketch-input"
                    placeholder="Order index"
                    value={moduleOrder}
                    onChange={(e) => setModuleOrder(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="sketch-btn-primary admin-btn-sm"
                  style={{ width: 'fit-content' }}
                >
                  Tambah Bab
                </button>
              </form>

              {modules.map((m) => (
                <div
                  key={m.module_id}
                  className={
                    m.module_id === selectedModuleId
                      ? 'admin-list-item is-selected'
                      : 'admin-list-item'
                  }
                >
                  <button
                    type="button"
                    onClick={() => setSelectedModuleId(m.module_id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      padding: 0,
                      flex: 1,
                    }}
                  >
                    <strong>
                      Bab {m.order_index}: {m.title}
                    </strong>
                  </button>
                  <div className="admin-row-actions">
                    <button
                      type="button"
                      className="sketch-btn-secondary admin-btn-sm"
                      onClick={() => handleMoveModuleOrder(m, -1)}
                    >
                      Naik
                    </button>
                    <button
                      type="button"
                      className="sketch-btn-secondary admin-btn-sm"
                      onClick={() => handleMoveModuleOrder(m, 1)}
                    >
                      Turun
                    </button>
                    <button
                      type="button"
                      className="sketch-btn-secondary admin-btn-sm"
                      onClick={() => handleDeleteModule(m.module_id)}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}

              {selectedModuleId && (
                <>
                  <form
                    className="admin-inline-form"
                    onSubmit={handleCreateContent}
                  >
                    <strong>+ Tambah Konten Teks / Video pada Bab Terpilih</strong>
                    <div className="form-grid-2">
                      <input
                        type="text"
                        className="sketch-input"
                        placeholder="Judul materi"
                        value={contentTitle}
                        onChange={(e) => setContentTitle(e.target.value)}
                        required
                      />
                      <select
                        className="sketch-input"
                        value={contentType}
                        onChange={(e) => setContentType(e.target.value)}
                      >
                        <option value="text">Teks</option>
                        <option value="video">Video (YouTube URL)</option>
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      className="sketch-input"
                      placeholder={
                        contentType === 'video'
                          ? 'https://www.youtube.com/watch?v=...'
                          : 'Isi materi teks...'
                      }
                      value={contentBody}
                      onChange={(e) => setContentBody(e.target.value)}
                      required
                    />
                    <div className="admin-row-actions">
                      <input
                        type="number"
                        min={1}
                        className="sketch-input"
                        style={{ maxWidth: '120px' }}
                        value={contentOrder}
                        onChange={(e) => setContentOrder(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="sketch-btn-primary admin-btn-sm"
                      >
                        Simpan Konten
                      </button>
                    </div>
                  </form>

                  {contents.map((c) => (
                    <div key={c.content_id} className="admin-list-item">
                      <div>
                        <strong>
                          #{c.order_index} {c.title}
                        </strong>
                        <div className="stat-label">{c.type}</div>
                      </div>
                      <button
                        type="button"
                        className="sketch-btn-secondary admin-btn-sm"
                        onClick={() => handleDeleteContent(c.content_id)}
                      >
                        Hapus
                      </button>
                    </div>
                  ))}

                  <form
                    className="admin-inline-form"
                    onSubmit={handleLinkProblem}
                  >
                    <strong>+ Tautkan Soal PUBLISHED ke Modul</strong>
                    <div className="form-grid-2">
                      <select
                        className="sketch-input"
                        value={linkProblemId}
                        onChange={(e) => setLinkProblemId(e.target.value)}
                      >
                        {publishedProblems.map((p) => (
                          <option key={p.problem_id} value={p.problem_id}>
                            {p.title} ({p.difficulty})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        className="sketch-input"
                        value={linkOrder}
                        onChange={(e) => setLinkOrder(e.target.value)}
                      />
                    </div>
                    <button
                      type="submit"
                      className="sketch-btn-primary admin-btn-sm"
                      style={{ width: 'fit-content' }}
                    >
                      Tautkan Soal
                    </button>
                  </form>

                  {moduleProblems.map((mp) => (
                    <div key={mp.problem_id} className="admin-list-item">
                      <div>
                        <strong>
                          #{mp.order_index}{' '}
                          {mp.problem?.title || mp.problem_id}
                        </strong>
                        <div className="stat-label">
                          {mp.problem?.difficulty || 'PUBLISHED'}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="sketch-btn-secondary admin-btn-sm"
                        onClick={() => handleUnlinkProblem(mp.problem_id)}
                      >
                        Lepas
                      </button>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
