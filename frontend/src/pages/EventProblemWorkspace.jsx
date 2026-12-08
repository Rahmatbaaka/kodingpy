import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertIcon, TerminalIcon } from '../components/SketchIcons';
import { getAuthSession } from '../services/authService';
import { getEventBySlug } from '../services/eventService';
import {
  getProblemBySlug,
  runSampleCode,
  submitSolution,
} from '../services/problemService';
import './EventPages.css';
import './ProblemPages.css';

const DEFAULT_CODE = `# Solusi Python 3 untuk kontes\n\ndef solve():\n    pass\n\nif __name__ == '__main__':\n    solve()\n`;

export default function EventProblemWorkspace() {
  const { slug, letter } = useParams();
  const [eventInfo, setEventInfo] = useState(null);
  const [problemDetail, setProblemDetail] = useState(null);
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODE);

  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [verdictResult, setVerdictResult] = useState(null);

  const { token } = getAuthSession();

  useEffect(() => {
    let active = true;
    getEventBySlug(slug)
      .then(async (eventRes) => {
        if (!active) return;
        const ev = eventRes?.data?.event;
        const list = eventRes?.data?.problems || [];
        const matched = list.find(
          (ep) =>
            String(ep.problem_letter || '').toUpperCase() ===
            String(letter || '').toUpperCase()
        );

        if (!ev || !matched || !matched.problem?.slug) {
          throw new Error(`Soal ${letter} tidak ditemukan pada kontes ini.`);
        }

        setEventInfo({ event: ev, entry: matched });
        const probRes = await getProblemBySlug(matched.problem.slug);
        if (!active) return;
        setProblemDetail(probRes?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat soal kontes.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, letter]);

  function handleEditorKeyDown(event) {
    if (event.key === 'Tab') {
      event.preventDefault();
      const { selectionStart, selectionEnd } = event.target;
      const nextCode =
        sourceCode.substring(0, selectionStart) +
        '    ' +
        sourceCode.substring(selectionEnd);
      setSourceCode(nextCode);

      requestAnimationFrame(() => {
        event.target.selectionStart = selectionStart + 4;
        event.target.selectionEnd = selectionStart + 4;
      });
    }
  }

  async function handleRunSample() {
    if (!problemDetail?.problem?.problem_id) return;
    setActionError('');
    setIsRunning(true);
    try {
      const res = await runSampleCode({
        problem_id: problemDetail.problem.problem_id,
        source_code: sourceCode,
      });
      setVerdictResult({ type: 'run', ...(res?.data || {}) });
    } catch (err) {
      setActionError(err?.message || 'Gagal menjalankan sample.');
    } finally {
      setIsRunning(false);
    }
  }

  async function handleSubmit() {
    if (!problemDetail?.problem?.problem_id || !eventInfo?.event?.event_id) return;
    setActionError('');
    setIsSubmitting(true);
    try {
      const res = await submitSolution({
        problem_id: problemDetail.problem.problem_id,
        source_code: sourceCode,
        event_id: eventInfo.event.event_id,
      });
      setVerdictResult({ type: 'submit', ...(res?.data || {}) });
    } catch (err) {
      setActionError(err?.message || 'Gagal mengirim solusi kontes.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <main className="problems-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Soal Kontes...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage || !problemDetail?.problem || !eventInfo?.event) {
    return (
      <main className="problems-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Soal Tidak Tersedia</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <Link
            to={`/events/${slug}`}
            className="sketch-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Kembali ke Lobby Kontes
          </Link>
        </div>
      </main>
    );
  }

  const { problem, sample_test_cases = [] } = problemDetail;
  const { event, entry } = eventInfo;

  const verdictClass =
    verdictResult?.status === 'Accepted'
      ? 'verdict-box verdict-box-accepted'
      : verdictResult
        ? 'verdict-box verdict-box-error'
        : 'verdict-box';

  return (
    <main className="problems-container">
      <div className="lms-header">
        <div>
          <div className="event-badges-row" style={{ marginBottom: '0.5rem' }}>
            <span className="event-type-badge">{event.title}</span>
            <span className="event-scoring-badge">
              Soal {entry.problem_letter} • Maks {entry.max_score}
            </span>
          </div>
          <h1 className="lms-title">
            {entry.problem_letter}. {problem.title}
          </h1>
          <div className="workspace-meta-row" style={{ marginTop: '0.45rem' }}>
            <span className="level-badge">{problem.difficulty}</span>
            <span className="level-badge">Time: {problem.time_limit_ms} ms</span>
            <span className="level-badge">
              Memory: {problem.memory_limit_mb} MB
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link
            to={`/events/${slug}`}
            className="sketch-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Lobby
          </Link>
          <Link
            to={`/events/${slug}/standings`}
            className="sketch-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Papan Skor
          </Link>
        </div>
      </div>

      <div className="workspace-grid">
        <section className="sketch-box workspace-panel">
          <h2 className="panel-title">Deskripsi Soal</h2>
          <p className="content-text-body">{problem.description}</p>

          <h2 className="panel-title">Contoh Input / Output</h2>
          {sample_test_cases.length === 0 ? (
            <p className="lms-state-text">
              Tidak ada sample test case untuk soal ini.
            </p>
          ) : (
            sample_test_cases.map((tc, idx) => (
              <div key={tc.test_case_id || idx} className="sample-case-box">
                <div>
                  <strong>Input #{idx + 1}</strong>
                  <pre className="sample-pre">{tc.input_data}</pre>
                </div>
                <div>
                  <strong>Expected Output #{idx + 1}</strong>
                  <pre className="sample-pre">{tc.expected_output}</pre>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="sketch-box workspace-panel">
          <div className="panel-heading-row">
            <h2 className="panel-title">Editor Python 3 (Event Mode)</h2>
            <TerminalIcon />
          </div>

          <textarea
            className="code-editor-textarea"
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            aria-label="Editor kode Python kontes"
          />

          <div className="workspace-actions">
            {!token ? (
              <span className="lms-state-text">
                <Link to="/login">Masuk terlebih dahulu</Link> untuk mengirim
                solusi kontes.
              </span>
            ) : (
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="sketch-btn-secondary"
                  onClick={handleRunSample}
                  disabled={isRunning || isSubmitting}
                >
                  {isRunning ? 'Menjalankan...' : 'Run Sample'}
                </button>
                <button
                  type="button"
                  className="sketch-btn-primary"
                  onClick={handleSubmit}
                  disabled={isRunning || isSubmitting}
                >
                  {isSubmitting ? 'Menilai...' : 'Submit Kontes'}
                </button>
              </div>
            )}
          </div>

          {actionError && (
            <div className="verdict-box verdict-box-error" role="alert">
              <strong>Gagal:</strong> {actionError}
            </div>
          )}

          {verdictResult && (
            <div className={verdictClass} role="status">
              <div className="progress-item-top">
                <strong>Verdict: {verdictResult.status}</strong>
                <span className="level-badge">
                  {verdictResult.passed_test_cases ?? 0}/
                  {verdictResult.total_test_cases ?? 0} passed •{' '}
                  {verdictResult.execution_time ?? 0} ms
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
