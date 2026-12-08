import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, TrophyIcon } from '../../components/SketchIcons';
import {
  addAdminEventProblem,
  createAdminEvent,
  deleteAdminEvent,
  deleteAdminEventProblem,
  finalizeEventRating,
  getAdminEventProblems,
  getAdminEvents,
} from '../../services/adminService';
import { getPublishedProblems } from '../../services/problemService';
import '../LmsPages.css';
import './AdminPages.css';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [eventProblems, setEventProblems] = useState([]);
  const [publishedProblems, setPublishedProblems] = useState([]);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState('CONTEST');
  const [scoringType, setScoringType] = useState('ICPC');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [freezeTime, setFreezeTime] = useState('');
  const [isRated, setIsRated] = useState(true);

  const [problemId, setProblemId] = useState('');
  const [problemLetter, setProblemLetter] = useState('A');
  const [maxScore, setMaxScore] = useState(100);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getAdminEvents(), getPublishedProblems()])
      .then(([eRes, pRes]) => {
        if (!active) return;
        const eList = Array.isArray(eRes?.data) ? eRes.data : [];
        const pList = Array.isArray(pRes?.data) ? pRes.data : [];
        setEvents(eList);
        setPublishedProblems(pList);
        if (pList.length > 0) setProblemId(pList[0].problem_id);
        if (eList.length > 0) setSelectedEventId(eList[0].event_id);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat daftar event.');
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
    if (!selectedEventId) return;
    let active = true;
    getAdminEventProblems(selectedEventId)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setEventProblems(list);
        const nextChar = String.fromCharCode(65 + list.length);
        setProblemLetter(nextChar);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat soal event.');
      });
    return () => {
      active = false;
    };
  }, [selectedEventId]);

  async function handleCreateEvent(e) {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await createAdminEvent({
        title,
        slug,
        description: description || null,
        event_type: eventType,
        scoring_type: scoringType,
        start_time: startTime,
        end_time: endTime,
        freeze_time: freezeTime || null,
        is_rated: isRated,
      });
      const created = res?.data;
      setEvents((prev) => [created, ...prev]);
      setSelectedEventId(created.event_id);
      setTitle('');
      setSlug('');
      setDescription('');
      setStatusMessage('Event baru berhasil dibuat.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal membuat event.');
    }
  }

  async function handleDeleteEvent(eventId) {
    setErrorMessage('');
    try {
      await deleteAdminEvent(eventId);
      const next = events.filter((ev) => ev.event_id !== eventId);
      setEvents(next);
      setSelectedEventId(next[0]?.event_id || '');
      setStatusMessage('Event dihapus.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menghapus event.');
    }
  }

  async function handleAddEventProblem(e) {
    e.preventDefault();
    if (!selectedEventId || !problemId) return;
    setErrorMessage('');
    setStatusMessage('');
    try {
      await addAdminEventProblem(selectedEventId, {
        problem_id: problemId,
        problem_letter: problemLetter,
        max_score: Number(maxScore) || 100,
      });
      const refreshed = await getAdminEventProblems(selectedEventId);
      const list = Array.isArray(refreshed?.data) ? refreshed.data : [];
      setEventProblems(list);
      setProblemLetter(String.fromCharCode(65 + list.length));
      setStatusMessage('Soal berhasil ditambahkan ke event.');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menambah soal event.');
    }
  }

  async function handleRemoveEventProblem(pId) {
    try {
      await deleteAdminEventProblem(selectedEventId, pId);
      setEventProblems((prev) => prev.filter((ep) => ep.problem_id !== pId));
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menghapus soal event.');
    }
  }

  async function handleFinalizeRating(eventId) {
    setErrorMessage('');
    setStatusMessage('');
    try {
      const res = await finalizeEventRating(eventId);
      const count = Array.isArray(res?.data) ? res.data.length : 0;
      setStatusMessage(
        `${res?.message || 'Finalisasi rating selesai.'} (${count} peserta diperbarui)`
      );
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal memfinalisasi rating.');
    }
  }

  if (isLoading) {
    return (
      <main className="admin-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Manajemen Event...</h1>
        </div>
      </main>
    );
  }

  const selectedEvent = events.find((e) => e.event_id === selectedEventId);
  const isEventEnded = selectedEvent
    ? new Date() >= new Date(selectedEvent.end_time)
    : false;

  return (
    <main className="admin-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            Kelola <span className="sketch-highlight">Event</span> &amp; Rating
          </h1>
          <p className="lms-subtitle">
            Buat kontes atau ujian kelas, tetapkan soal A/B/C, dan finalisasi
            rating setelah acara berakhir.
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
          <h2 className="panel-title">Daftar Event</h2>
          <form className="admin-inline-form" onSubmit={handleCreateEvent}>
            <strong>+ Buat Kontes / Ujian Baru</strong>
            <input
              type="text"
              className="sketch-input"
              placeholder="Judul event"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="text"
              className="sketch-input"
              placeholder="slug-event"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
            />
            <textarea
              rows={2}
              className="sketch-input"
              placeholder="Deskripsi singkat"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="form-grid-2">
              <select
                className="sketch-input"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
              >
                <option value="CONTEST">CONTEST</option>
                <option value="CLASS_EXAM">CLASS_EXAM</option>
                <option value="TRAINING_CAMP">TRAINING_CAMP</option>
              </select>
              <select
                className="sketch-input"
                value={scoringType}
                onChange={(e) => setScoringType(e.target.value)}
              >
                <option value="ICPC">ICPC</option>
                <option value="IOI">IOI</option>
                <option value="PASS_FAIL">PASS_FAIL</option>
              </select>
            </div>
            <label className="form-label">Waktu Mulai</label>
            <input
              type="datetime-local"
              className="sketch-input"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
            <label className="form-label">Waktu Selesai</label>
            <input
              type="datetime-local"
              className="sketch-input"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
            <label className="form-label">Freeze Time (Opsional)</label>
            <input
              type="datetime-local"
              className="sketch-input"
              value={freezeTime}
              onChange={(e) => setFreezeTime(e.target.value)}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <input
                type="checkbox"
                checked={isRated}
                onChange={(e) => setIsRated(e.target.checked)}
              />
              <span>Event Rated (Memengaruhi Rating)</span>
            </label>
            <button type="submit" className="sketch-btn-primary admin-btn-sm">
              Simpan Event
            </button>
          </form>

          {events.map((ev) => (
            <div
              key={ev.event_id}
              className={
                ev.event_id === selectedEventId
                  ? 'admin-list-item is-selected'
                  : 'admin-list-item'
              }
            >
              <button
                type="button"
                onClick={() => setSelectedEventId(ev.event_id)}
                style={{
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: 0,
                  flex: 1,
                }}
              >
                <strong>{ev.title}</strong>
                <div className="stat-label">
                  {ev.event_type} • {ev.scoring_type}
                </div>
              </button>
              <button
                type="button"
                className="sketch-btn-secondary admin-btn-sm"
                onClick={() => handleDeleteEvent(ev.event_id)}
              >
                Hapus
              </button>
            </div>
          ))}
        </aside>

        <section className="sketch-box admin-panel">
          <div className="panel-heading-row">
            <h2 className="panel-title">Soal Event &amp; Finalisasi Rating</h2>
            <TrophyIcon />
          </div>

          {!selectedEvent ? (
            <p className="lms-state-text">
              Pilih atau buat event terlebih dahulu.
            </p>
          ) : (
            <>
              <div className="admin-list-item">
                <div>
                  <strong>{selectedEvent.title}</strong>
                  <div className="stat-label">
                    {new Date(selectedEvent.start_time).toLocaleString('id-ID')}{' '}
                    s/d{' '}
                    {new Date(selectedEvent.end_time).toLocaleString('id-ID')}
                  </div>
                </div>
                {selectedEvent.is_rated && (
                  <button
                    type="button"
                    className="sketch-btn-primary"
                    disabled={!isEventEnded}
                    onClick={() => handleFinalizeRating(selectedEvent.event_id)}
                    title={
                      isEventEnded
                        ? 'Hitung dan simpan rating peserta'
                        : 'Tersedia setelah event selesai'
                    }
                  >
                    Finalisasi Rating
                  </button>
                )}
              </div>

              <form
                className="admin-inline-form"
                onSubmit={handleAddEventProblem}
              >
                <strong>+ Tambah Soal ke Event (Huruf A / B / C)</strong>
                <div className="form-grid-2">
                  <select
                    className="sketch-input"
                    value={problemId}
                    onChange={(e) => setProblemId(e.target.value)}
                  >
                    {publishedProblems.map((p) => (
                      <option key={p.problem_id} value={p.problem_id}>
                        {p.title} ({p.difficulty})
                      </option>
                    ))}
                  </select>
                  <div className="admin-row-actions">
                    <input
                      type="text"
                      maxLength={3}
                      className="sketch-input"
                      style={{ maxWidth: '80px' }}
                      placeholder="A"
                      value={problemLetter}
                      onChange={(e) =>
                        setProblemLetter(e.target.value.toUpperCase())
                      }
                      required
                    />
                    <input
                      type="number"
                      min={1}
                      className="sketch-input"
                      style={{ maxWidth: '110px' }}
                      placeholder="Skor"
                      value={maxScore}
                      onChange={(e) => setMaxScore(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="sketch-btn-primary admin-btn-sm"
                  style={{ width: 'fit-content' }}
                >
                  Tambahkan Soal
                </button>
              </form>

              {eventProblems.map((ep) => (
                <div key={ep.problem_id} className="admin-list-item">
                  <div>
                    <strong>
                      [{ep.problem_letter}] {ep.problem?.title || ep.problem_id}
                    </strong>
                    <div className="stat-label">Max Score: {ep.max_score}</div>
                  </div>
                  <button
                    type="button"
                    className="sketch-btn-secondary admin-btn-sm"
                    onClick={() => handleRemoveEventProblem(ep.problem_id)}
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
