import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon } from '../components/SketchIcons';
import {
  createMyProblem,
  getMyProblems,
  updateMyProblem,
} from '../services/problemService';
import './ProblemPages.css';

const EMPTY_TEST_CASE = {
  input_data: '',
  expected_output: '',
  points: 10,
  is_sample: true,
};

export default function ProblemForm() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(slug);

  const [problemId, setProblemId] = useState('');
  const [title, setTitle] = useState('');
  const [problemSlug, setProblemSlug] = useState('');
  const [difficulty, setDifficulty] = useState('Easy');
  const [timeLimitMs, setTimeLimitMs] = useState(1000);
  const [memoryLimitMb, setMemoryLimitMb] = useState(256);
  const [description, setDescription] = useState('');
  const [editorialContent, setEditorialContent] = useState('');
  const [tagIdsInput, setTagIdsInput] = useState('');
  const [testCases, setTestCases] = useState([{ ...EMPTY_TEST_CASE }]);

  const [isLoading, setIsLoading] = useState(isEdit);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    let active = true;

    getMyProblems()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        const found = list.find((p) => p.slug === slug);
        if (!found) {
          setErrorMessage('Soal tidak ditemukan pada daftar soal Anda.');
          return;
        }
        setProblemId(found.problem_id);
        setTitle(found.title || '');
        setProblemSlug(found.slug || '');
        setDifficulty(found.difficulty || 'Easy');
        setTimeLimitMs(found.time_limit_ms || 1000);
        setMemoryLimitMb(found.memory_limit_mb || 256);
        setDescription(found.description || '');
        setEditorialContent(found.editorial_content || '');
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err?.message || 'Gagal memuat data soal.');
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isEdit, slug]);

  function handleAddTestCase() {
    setTestCases((prev) => [
      ...prev,
      { input_data: '', expected_output: '', points: 10, is_sample: false },
    ]);
  }

  function handleRemoveTestCase(index) {
    setTestCases((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleTestCaseChange(index, field, value) {
    setTestCases((prev) =>
      prev.map((tc, idx) => (idx === index ? { ...tc, [field]: value } : tc))
    );
  }

  async function handleSubmit(targetStatus) {
    setErrorMessage('');
    if (!title.trim() || !problemSlug.trim() || !description.trim()) {
      setErrorMessage('Judul, slug, dan deskripsi soal wajib diisi.');
      return;
    }

    const parsedTagIds = tagIdsInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);

    const payload = {
      title: title.trim(),
      slug: problemSlug.trim().toLowerCase(),
      difficulty,
      time_limit_ms: Number(timeLimitMs) || 1000,
      memory_limit_mb: Number(memoryLimitMb) || 256,
      description: description.trim(),
      editorial_content: editorialContent.trim() || null,
      status: targetStatus,
      tag_ids: parsedTagIds,
      test_cases: testCases,
    };

    setIsSaving(true);
    try {
      if (isEdit) {
        await updateMyProblem(problemId, payload);
      } else {
        await createMyProblem(payload);
      }
      navigate('/my-problems');
    } catch (err) {
      setErrorMessage(err?.message || 'Gagal menyimpan soal.');
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <main className="problems-container">
        <div className="sketch-box lms-state-box" role="status">
          <h1 className="lms-state-title">Memuat Form Soal...</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="problems-container">
      <div className="lms-header">
        <div>
          <h1 className="lms-title">
            {isEdit ? 'Edit Soal' : 'Buat Soal Baru'}
          </h1>
          <p className="lms-subtitle">
            Lengkapi deskripsi, batas eksekusi, tag, dan test case (sample &amp;
            hidden).
          </p>
        </div>

        <Link
          to="/my-problems"
          className="sketch-btn-secondary"
          style={{ textDecoration: 'none' }}
        >
          Kembali ke Soal Saya
        </Link>
      </div>

      <form
        className="sketch-box problem-form-card"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="prob-title" className="form-label">
              Judul Soal
            </label>
            <input
              id="prob-title"
              type="text"
              className="sketch-input form-input-full"
              placeholder="Contoh: Jumlah Dua Bilangan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="prob-slug" className="form-label">
              Slug URL
            </label>
            <input
              id="prob-slug"
              type="text"
              className="sketch-input form-input-full"
              placeholder="contoh: jumlah-dua-bilangan"
              value={problemSlug}
              onChange={(e) => setProblemSlug(e.target.value)}
              disabled={isEdit}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="prob-diff" className="form-label">
              Difficulty
            </label>
            <select
              id="prob-diff"
              className="sketch-input form-input-full"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="prob-tags" className="form-label">
              Tag IDs (pisahkan dengan koma)
            </label>
            <input
              id="prob-tags"
              type="text"
              className="sketch-input form-input-full"
              placeholder="Contoh: 1, 2"
              value={tagIdsInput}
              onChange={(e) => setTagIdsInput(e.target.value)}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="prob-time" className="form-label">
              Time Limit (ms)
            </label>
            <input
              id="prob-time"
              type="number"
              min={100}
              className="sketch-input form-input-full"
              value={timeLimitMs}
              onChange={(e) => setTimeLimitMs(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="prob-mem" className="form-label">
              Memory Limit (MB)
            </label>
            <input
              id="prob-mem"
              type="number"
              min={32}
              className="sketch-input form-input-full"
              value={memoryLimitMb}
              onChange={(e) => setMemoryLimitMb(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="prob-desc" className="form-label">
            Deskripsi Soal
          </label>
          <textarea
            id="prob-desc"
            rows={5}
            className="sketch-input form-input-full"
            placeholder="Jelaskan format input, output, dan batasan soal..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="prob-editorial" className="form-label">
            Editorial / Pembahasan (Opsional)
          </label>
          <textarea
            id="prob-editorial"
            rows={3}
            className="sketch-input form-input-full"
            placeholder="Catatan pendekatan solusi..."
            value={editorialContent}
            onChange={(e) => setEditorialContent(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div className="panel-heading-row">
            <h2 className="panel-title">Test Cases</h2>
            <button
              type="button"
              className="sketch-btn-secondary"
              onClick={handleAddTestCase}
            >
              + Tambah Test Case
            </button>
          </div>

          {testCases.map((tc, index) => (
            <div key={index} className="testcase-editor-card">
              <div className="my-problem-head">
                <strong>Test Case #{index + 1}</strong>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <input
                      type="checkbox"
                      checked={tc.is_sample}
                      onChange={(e) =>
                        handleTestCaseChange(index, 'is_sample', e.target.checked)
                      }
                    />
                    <span>is_sample (Tampil di Soal)</span>
                  </label>
                  {testCases.length > 1 && (
                    <button
                      type="button"
                      className="sketch-btn-secondary"
                      style={{ padding: '0.25rem 0.65rem', fontSize: '0.85rem' }}
                      onClick={() => handleRemoveTestCase(index)}
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label">Input Data</label>
                  <textarea
                    rows={2}
                    className="sketch-input form-input-full"
                    value={tc.input_data}
                    onChange={(e) =>
                      handleTestCaseChange(index, 'input_data', e.target.value)
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Expected Output</label>
                  <textarea
                    rows={2}
                    className="sketch-input form-input-full"
                    value={tc.expected_output}
                    onChange={(e) =>
                      handleTestCaseChange(
                        index,
                        'expected_output',
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>

              <div className="form-field" style={{ maxWidth: '160px' }}>
                <label className="form-label">Poin</label>
                <input
                  type="number"
                  min={0}
                  className="sketch-input form-input-full"
                  value={tc.points}
                  onChange={(e) =>
                    handleTestCaseChange(index, 'points', Number(e.target.value))
                  }
                />
              </div>
            </div>
          ))}
        </div>

        {errorMessage && (
          <div className="verdict-box verdict-box-error" role="alert">
            <AlertIcon />
            <span>{errorMessage}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="sketch-btn-secondary"
            disabled={isSaving}
            onClick={() => handleSubmit('DRAFT')}
          >
            Simpan Draft
          </button>
          <button
            type="button"
            className="sketch-btn-primary"
            disabled={isSaving}
            onClick={() => handleSubmit('PENDING_REVIEW')}
          >
            Ajukan Review
          </button>
        </div>
      </form>
    </main>
  );
}
