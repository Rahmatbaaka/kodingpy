const jwt = require('jsonwebtoken');
const Problem = require('../models/Problem');
const TestCase = require('../models/TestCase');
const Tag = require('../models/Tag');
const ProblemTag = require('../models/ProblemTag');
const ProblemReview = require('../models/ProblemReview');
const Submission = require('../models/Submission');

const ALLOWED_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const ALLOWED_AUTHOR_STATUSES = ['DRAFT', 'PENDING_REVIEW'];
const SLUG_REGEX = /^[a-z0-9-]+$/;
const MAX_TEST_CASES = 50;
const MAX_TAGS = 10;

const extractOptionalUserId = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded?.user_id && decoded?.role !== 'admin') {
      return String(decoded.user_id);
    }
    return null;
  } catch {
    return null;
  }
};

exports.getPublishedProblems = async (req, res, next) => {
  try {
    const filter = { status: 'PUBLISHED' };

    if (req.query.difficulty !== undefined && String(req.query.difficulty).trim() !== '') {
      const difficulty = String(req.query.difficulty).trim();
      if (!ALLOWED_DIFFICULTIES.includes(difficulty)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Filter difficulty tidak valid. Gunakan Easy, Medium, atau Hard.',
        });
      }
      filter.difficulty = difficulty;
    }

    if (req.query.tag !== undefined && String(req.query.tag).trim() !== '') {
      const tagSlug = String(req.query.tag).toLowerCase().trim();
      const tag = await Tag.findOne({ slug: tagSlug }).lean();
      if (!tag) {
        return res.status(200).json({
          success: true,
          data: [],
          message: 'Daftar soal berhasil diambil.',
        });
      }
      const problemTags = await ProblemTag.find({ tag_id: tag.tag_id }).lean();
      const taggedProblemIds = problemTags.map((pt) => pt.problem_id);
      filter.problem_id = { $in: taggedProblemIds };
    }

    const problems = await Problem.find(filter)
      .select('problem_id title slug difficulty time_limit_ms memory_limit_mb author_id status created_at published_at -_id')
      .sort({ created_at: -1 })
      .lean();

    const optionalUserId = extractOptionalUserId(req);
    const acceptedSet = new Set();

    if (optionalUserId && problems.length > 0) {
      const problemIds = problems.map((p) => p.problem_id);
      const acceptedSubs = await Submission.find({
        user_id: optionalUserId,
        problem_id: { $in: problemIds },
        status: 'Accepted',
      })
        .select('problem_id -_id')
        .lean();

      acceptedSubs.forEach((s) => acceptedSet.add(s.problem_id));
    }

    const data = problems.map((p) => ({
      ...p,
      is_accepted: acceptedSet.has(p.problem_id),
    }));

    return res.status(200).json({
      success: true,
      data,
      message: 'Daftar soal berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getProblemBySlug = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Slug soal wajib disertakan.',
      });
    }

    const problem = await Problem.findOne({ slug, status: 'PUBLISHED' }).lean();
    if (!problem) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Soal tidak ditemukan atau belum dipublikasikan.',
      });
    }

    const [sampleTestCases, problemTags] = await Promise.all([
      TestCase.find({ problem_id: problem.problem_id, is_sample: true })
        .select('test_case_id input_data expected_output points is_sample -_id')
        .lean(),
      ProblemTag.find({ problem_id: problem.problem_id }).lean(),
    ]);

    const tagIds = problemTags.map((pt) => pt.tag_id);
    const tags = tagIds.length
      ? await Tag.find({ tag_id: { $in: tagIds } })
          .select('tag_id name slug -_id')
          .lean()
      : [];

    return res.status(200).json({
      success: true,
      data: {
        problem,
        sample_test_cases: sampleTestCases,
        tags,
      },
      message: 'Detail soal berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyProblems = async (req, res, next) => {
  try {
    const problems = await Problem.find({ author_id: req.user.user_id })
      .sort({ created_at: -1 })
      .lean();

    const problemIds = problems.map((p) => p.problem_id);
    const reviews = problemIds.length
      ? await ProblemReview.find({ problem_id: { $in: problemIds } })
          .sort({ reviewed_at: -1 })
          .lean()
      : [];

    const latestReviewMap = new Map();
    reviews.forEach((rev) => {
      if (!latestReviewMap.has(rev.problem_id)) {
        latestReviewMap.set(rev.problem_id, rev);
      }
    });

    const data = problems.map((p) => {
      const review = latestReviewMap.get(p.problem_id);
      return {
        ...p,
        feedback_notes: review ? review.feedback_notes : null,
        review_status: review ? review.review_status : null,
        reviewed_at: review ? review.reviewed_at : null,
      };
    });

    return res.status(200).json({
      success: true,
      data,
      message: 'Daftar soal buatan Anda berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.createMyProblem = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const slug = String(req.body.slug || '')
      .toLowerCase()
      .trim();
    const description = String(req.body.description || '').trim();
    const difficulty = String(req.body.difficulty || '').trim();
    const status = String(req.body.status || 'DRAFT').trim();
    const time_limit_ms = Number(req.body.time_limit_ms) || 1000;
    const memory_limit_mb = Number(req.body.memory_limit_mb) || 256;
    const editorial_content = req.body.editorial_content
      ? String(req.body.editorial_content)
      : null;

    if (!title || !slug || !description || !ALLOWED_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Title, slug, description, dan difficulty (Easy/Medium/Hard) wajib diisi.',
      });
    }

    if (!SLUG_REGEX.test(slug)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).',
      });
    }

    const rawTestCases = Array.isArray(req.body.test_cases) ? req.body.test_cases : [];
    const rawTagIds = Array.isArray(req.body.tag_ids) ? req.body.tag_ids : [];
    if (rawTestCases.length > MAX_TEST_CASES || rawTagIds.length > MAX_TAGS) {
      return res.status(400).json({
        success: false,
        data: null,
        message: `Maksimal ${MAX_TEST_CASES} test cases dan ${MAX_TAGS} tag per soal.`,
      });
    }

    if (!ALLOWED_AUTHOR_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Status soal baru hanya boleh DRAFT atau PENDING_REVIEW.',
      });
    }

    const problem_id = `PRB${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const newProblem = await Problem.create({
      problem_id,
      title,
      slug,
      description,
      difficulty,
      time_limit_ms: Math.max(100, time_limit_ms),
      memory_limit_mb: Math.max(32, memory_limit_mb),
      author_id: req.user.user_id,
      editorial_content,
      status,
      created_at: new Date(),
      published_at: null,
    });

    const tagIds = Array.isArray(req.body.tag_ids) ? req.body.tag_ids : [];
    if (tagIds.length > 0) {
      const tagDocs = tagIds
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id))
        .map((tag_id) => ({ problem_id, tag_id }));
      if (tagDocs.length > 0) {
        await ProblemTag.insertMany(tagDocs, { ordered: false }).catch(() => {});
      }
    }

    const testCases = Array.isArray(req.body.test_cases) ? req.body.test_cases : [];
    if (testCases.length > 0) {
      const tcDocs = testCases.map((tc, idx) => ({
        test_case_id: `TC${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
        problem_id,
        input_data: String(tc.input_data ?? ''),
        expected_output: String(tc.expected_output ?? ''),
        points: Math.max(0, Number(tc.points) || 0),
        is_sample: Boolean(tc.is_sample),
      }));
      await TestCase.insertMany(tcDocs);
    }

    return res.status(201).json({
      success: true,
      data: newProblem,
      message: 'Soal berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateMyProblem = async (req, res, next) => {
  try {
    const problemId = String(req.params.problemId || '').trim();
    const existing = await Problem.findOne({
      problem_id: problemId,
      author_id: req.user.user_id,
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Soal tidak ditemukan atau Anda bukan pembuatnya.',
      });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
    if (req.body.difficulty !== undefined) {
      const diff = String(req.body.difficulty).trim();
      if (!ALLOWED_DIFFICULTIES.includes(diff)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Difficulty tidak valid.',
        });
      }
      updates.difficulty = diff;
    }
    if (req.body.status !== undefined) {
      const nextStatus = String(req.body.status).trim();
      if (!ALLOWED_AUTHOR_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Status hanya boleh DRAFT atau PENDING_REVIEW.',
        });
      }
      updates.status = nextStatus;
    }
    if (req.body.time_limit_ms !== undefined) {
      updates.time_limit_ms = Math.max(100, Number(req.body.time_limit_ms) || 1000);
    }
    if (req.body.memory_limit_mb !== undefined) {
      updates.memory_limit_mb = Math.max(32, Number(req.body.memory_limit_mb) || 256);
    }
    if (req.body.editorial_content !== undefined) {
      updates.editorial_content = req.body.editorial_content
        ? String(req.body.editorial_content)
        : null;
    }

    const updated = await Problem.findOneAndUpdate(
      { problem_id: problemId, author_id: req.user.user_id },
      { $set: updates },
      { new: true }
    ).lean();

    if (Array.isArray(req.body.test_cases)) {
      if (req.body.test_cases.length > MAX_TEST_CASES) {
        return res.status(400).json({
          success: false,
          data: null,
          message: `Maksimal ${MAX_TEST_CASES} test cases per soal.`,
        });
      }
      await TestCase.deleteMany({ problem_id: problemId });
      if (req.body.test_cases.length > 0) {
        const tcDocs = req.body.test_cases.map((tc, idx) => ({
          test_case_id: `TC${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
          problem_id: problemId,
          input_data: String(tc.input_data ?? ''),
          expected_output: String(tc.expected_output ?? ''),
          points: Math.max(0, Number(tc.points) || 0),
          is_sample: Boolean(tc.is_sample),
        }));
        await TestCase.insertMany(tcDocs);
      }
    }

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Soal berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteMyProblem = async (req, res, next) => {
  try {
    const problemId = String(req.params.problemId || '').trim();
    const deleted = await Problem.findOneAndDelete({
      problem_id: problemId,
      author_id: req.user.user_id,
    }).lean();

    if (!deleted) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Soal tidak ditemukan atau Anda bukan pembuatnya.',
      });
    }

    await Promise.all([
      TestCase.deleteMany({ problem_id: problemId }),
      ProblemTag.deleteMany({ problem_id: problemId }),
    ]);

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Soal berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
};
