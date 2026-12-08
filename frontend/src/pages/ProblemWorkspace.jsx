import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertIcon, TerminalIcon } from '../components/SketchIcons';
import { getAuthSession } from '../services/authService';
import {
  getProblemBySlug,
  runSampleCode,
  submitSolution,
} from '../services/problemService';
import './ProblemPages.css';

const DEFAULT_CODE = `# Tulis solusi Python 3 kamu di sini\n\ndef solve():\n    pass\n\nif __name__ == '__main__':\n    solve()\n`;

export default function ProblemWorkspace() {
  const { slug } = useParams();
  const [detail, setDetail] = useState(null);
  const [leftTab, setLeftTab] = useState('deskripsi');
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODE);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [verdictResult, setVerdictResult] = useState(null);
  const [submissionHistory, setSubmissionHistory] = useState([]);

  const { token } = getAuthSession();

  useEffect(() => {
    let active = true;
    getProblemBySlug(slug)
      .then((res) => {
        if (!active) return;
        setDetail(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat soal.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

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
    if (!detail?.problem?.problem_id) return;
    setActionError('');
    setIsRunning(true);
    try {
      const res = await runSampleCode({
        problem_id: detail.problem.problem_id,
        source_code: sourceCode,
      });
      setVerdictResult({
        type: 'run',
        ...(res?.data || {}),
      });
    } catch (err) {
      setActionError(err?.message || 'Gagal menjalankan sample.');
    } finally {
      setIsRunning(false);
    }
  }

  async function handleSubmit() {
    if (!detail?.problem?.problem_id) return;
    setActionError('');
    setIsSubmitting(true);
    try {
      const res = await submitSolution({
        problem_id: detail.problem.problem_id,
        source_code: sourceCode,
      });
      const sub = res?.data || {};
      setVerdictResult({
        type: 'submit',
        ...sub,
      });
      setSubmissionHistory((prev) => [sub, ...prev]);
    } catch (err) {
      setActionError(err?.message || 'Gagal mengirim solusi.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <main className="problems-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Workspace Soal...</h1>
        </div>
      </main>
    );
  }

  if (errorMessage || !detail?.problem) {
    return (
      <main className="problems-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Soal Tidak Ditemukan</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <Link
            to="/problems"
            className="sketch-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Kembali ke Bank Soal
          </Link>
        </div>
      </main>
    );
  }

  const { problem, sample_test_cases = [], tags = [] } = detail;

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
          <h1 className="lms-title">{problem.title}</h1>
          <div className="workspace-meta-row" style={{ marginTop: '0.5rem' }}>
            <span className="level-badge">{problem.difficulty}</span>
            <span className="level-badge">
              Time: {problem.time_limit_ms} ms
            </span>
            <span className="level-badge">
              Memory: {problem.memory_limit_mb} MB
            </span>
            {tags.map((t) => (
              <span key={t.tag_id} className="enrolled-badge">
                #{t.name}
              </span>
            ))}
          </div>
        </div>

        <Link
          to="/problems"
          className="sketch-btn-secondary"
          style={{ textDecoration: 'none' }}
        >
          Daftar Soal
        </Link>
      </div>

      <div className="workspace-grid">
        <section className="sketch-box workspace-panel">
          <div className="learn-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'deskripsi'}
              onClick={() => setLeftTab('deskripsi')}
              className={
                leftTab === 'deskripsi'
                  ? 'sketch-btn-primary'
                  : 'sketch-btn-secondary'
              }
            >
              Deskripsi
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'editorial'}
              onClick={() => setLeftTab('editorial')}
              className={
                leftTab === 'editorial'
                  ? 'sketch-btn-primary'
                  : 'sketch-btn-secondary'
              }
            >
              Editorial
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'riwayat'}
              onClick={() => setLeftTab('riwayat')}
              className={
                leftTab === 'riwayat'
                  ? 'sketch-btn-primary'
                  : 'sketch-btn-secondary'
              }
            >
              Riwayat Submisi ({submissionHistory.length})
            </button>
          </div>

          {leftTab === 'deskripsi' && (
            <>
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
            </>
          )}

          {leftTab === 'editorial' && (
            <p className="content-text-body">
              {problem.editorial_content ||
                'Editorial belum tersedia untuk soal ini.'}
            </p>
          )}

          {leftTab === 'riwayat' && (
            <div className="submission-list">
              {submissionHistory.length === 0 ? (
                <p className="lms-state-text">
                  Belum ada submisi pada sesi ini.
                </p>
              ) : (
                submissionHistory.map((sub) => (
                  <div key={sub.submission_id} className="submission-row">
                    <div>
                      <strong>{sub.status}</strong>
                      <div className="stat-label">
                        {sub.passed_test_cases}/{sub.total_test_cases} test case •{' '}
                        {sub.execution_time} ms
                      </div>
                    </div>
                    <span className="level-badge">{sub.submission_id}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        <section className="sketch-box workspace-panel">
          <div className="panel-heading-row">
            <h2 className="panel-title">Editor Python 3</h2>
            <TerminalIcon />
          </div>

          <textarea
            className="code-editor-textarea"
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            aria-label="Editor kode Python"
          />

          <div className="workspace-actions">
            {!token ? (
              <span className="lms-state-text">
                <Link to="/login">Masuk terlebih dahulu</Link> untuk menjalankan
                atau mengirim solusi.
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
                  {isSubmitting ? 'Menilai...' : 'Submit'}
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
                <strong>
                  Verdict: {verdictResult.status}
                </strong>
                <span className="level-badge">
                  {verdictResult.passed_test_cases ?? 0}/
                  {verdictResult.total_test_cases ?? 0} passed •{' '}
                  {verdictResult.execution_time ?? 0} ms
                </span>
              </div>

              {Array.isArray(verdictResult.results) &&
                verdictResult.results.map((r, i) => (
                  <div key={r.test_case_id || i} style={{ fontSize: '0.86rem' }}>
                    <strong>Sample #{i + 1}:</strong> {r.status} ({r.execution_time} ms)
                    {r.stderr && <pre className="sample-pre">{r.stderr}</pre>}
                    {r.stdout !== undefined && r.status === 'Wrong Answer' && (
                      <pre className="sample-pre">Output: {r.stdout}</pre>
                    )}
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
