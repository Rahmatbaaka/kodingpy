import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, TerminalIcon } from '../../components/SketchIcons';
import {
  getReviewDetail,
  submitProblemReview,
  testRunReviewProblem,
} from '../../services/adminService';
import '../LmsPages.css';
import '../ProblemPages.css';
import './AdminPages.css';

export default function AdminReviewDetail() {
  const { problemId } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [sourceCode, setSourceCode] = useState(
    '# Uji coba solusi Python terhadap semua test case\n'
  );
  const [testRunResult, setTestRunResult] = useState(null);
  const [feedbackNotes, setFeedbackNotes] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    getReviewDetail(problemId)
      .then((res) => {
        if (!active) return;
        setDetail(res?.data || null);
        setErrorMessage('');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat detail soal.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [problemId]);

  async function handleTestRun() {
    setErrorMessage('');
    setIsRunning(true);
    try {
      const res = await testRunReviewProblem(problemId, sourceCode);
      setTestRunResult(res?.data || null);
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menjalankan uji coba kode.');
    } finally {
      setIsRunning(false);
    }
  }

  async function handleDecision(review_status) {
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await submitProblemReview(problemId, {
        review_status,
        feedback_notes: feedbackNotes.trim() || null,
      });
      navigate('/admin/reviews');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menyimpan keputusan review.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <main className="admin-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Inspeksi Soal...</h1>
        </div>
      </main>
    );
  }

  if (!detail) {
    return (
      <main className="admin-container">
        <div className="sketch-box lms-state-box" role="alert">
          <AlertIcon />
          <h1 className="lms-state-title">Soal Tidak Ditemukan</h1>
          <p className="lms-state-text">{errorMessage}</p>
          <Link
            to="/admin/reviews"
            className="sketch-btn-secondary"
            style={{ textDecoration: 'none' }}
          >
            Kembali ke Antrean
          </Link>
        </div>
      </main>
    );
  }

  const testCases = detail.test_cases || [];
  const tags = detail.problem_tags || [];

  return (
    <main className="admin-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">{detail.title}</h1>
          <div className="workspace-meta-row" style={{ marginTop: '0.5rem' }}>
            <span className="level-badge">{detail.difficulty}</span>
            <span className="level-badge">{detail.status}</span>
            <span className="level-badge">
              Penulis: {detail.author_username}
            </span>
            {tags.map((t) => (
              <span key={t.tag_id} className="enrolled-badge">
                #{t.name || t.tag_id}
              </span>
            ))}
          </div>
        </div>
        <Link
          to="/admin/reviews"
          className="sketch-btn-secondary"
          style={{ textDecoration: 'none' }}
        >
          ← Kembali ke Antrean
        </Link>
      </div>

      {errorMessage && (
        <div className="verdict-box verdict-box-error" role="alert">
          <AlertIcon /> <span>{errorMessage}</span>
        </div>
      )}

      <div className="workspace-grid">
        <section className="sketch-box workspace-panel">
          <h2 className="panel-title">Deskripsi &amp; Editorial</h2>
          <p className="content-text-body">{detail.description}</p>
          {detail.editorial_content && (
            <>
              <h3 className="panel-title">Editorial</h3>
              <p className="content-text-body">{detail.editorial_content}</p>
            </>
          )}

          <h2 className="panel-title">
            Semua Test Cases ({testCases.length})
          </h2>
          {testCases.map((tc, idx) => (
            <div key={tc.test_case_id || idx} className="testcase-editor-card">
              <div className="my-problem-head">
                <strong>
                  Test Case #{idx + 1} ({tc.points} poin)
                </strong>
                <span
                  className={tc.is_sample ? 'enrolled-badge' : 'hidden-tc-badge'}
                >
                  {tc.is_sample ? 'Sample' : 'Hidden Test Case'}
                </span>
              </div>
              <div className="sample-case-box">
                <div>
                  <strong>Input</strong>
                  <pre className="sample-pre">{tc.input_data}</pre>
                </div>
                <div>
                  <strong>Expected Output</strong>
                  <pre className="sample-pre">{tc.expected_output}</pre>
                </div>
              </div>
            </div>
          ))}
        </section>

        <section className="sketch-box workspace-panel">
          <div className="panel-heading-row">
            <h2 className="panel-title">Uji Coba Kode &amp; Keputusan</h2>
            <TerminalIcon />
          </div>

          <textarea
            className="code-editor-textarea"
            value={sourceCode}
            onChange={(e) => setSourceCode(e.target.value)}
            spellCheck={false}
          />

          <button
            type="button"
            className="sketch-btn-secondary"
            onClick={handleTestRun}
            disabled={isRunning}
            style={{ width: 'fit-content' }}
          >
            {isRunning ? 'Menjalankan Uji Coba...' : 'Uji Coba Kode (Semua TC)'}
          </button>

          {testRunResult && (
            <div className="verdict-box" role="status">
              <strong>
                Hasil: {testRunResult.passed_test_cases}/
                {testRunResult.total_test_cases} test case lolos
              </strong>
              {(testRunResult.results || []).map((r, i) => (
                <div key={r.test_case_id || i} style={{ fontSize: '0.86rem' }}>
                  <strong>
                    TC #{i + 1} ({r.is_sample ? 'Sample' : 'Hidden'}):
                  </strong>{' '}
                  {r.status} ({r.execution_time} ms)
                  {r.stderr && <pre className="sample-pre">{r.stderr}</pre>}
                </div>
              ))}
            </div>
          )}

          <div className="admin-inline-form">
            <label htmlFor="feedback-notes" className="form-label">
              Catatan Review (feedback_notes)
            </label>
            <textarea
              id="feedback-notes"
              rows={3}
              className="sketch-input"
              placeholder="Berikan catatan revisi atau alasan penolakan..."
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
            />

            <div className="admin-row-actions">
              <button
                type="button"
                className="sketch-btn-primary"
                disabled={isSubmitting}
                onClick={() => handleDecision('APPROVED')}
              >
                Approve &amp; Publish
              </button>
              <button
                type="button"
                className="sketch-btn-secondary"
                disabled={isSubmitting}
                onClick={() => handleDecision('REVISION_NEEDED')}
              >
                Revision Needed
              </button>
              <button
                type="button"
                className="sketch-btn-secondary"
                disabled={isSubmitting}
                onClick={() => handleDecision('REJECTED')}
              >
                Reject
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
