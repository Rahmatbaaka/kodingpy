const User = require('../models/User');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Content = require('../models/Content');
const Enrollment = require('../models/Enrollment');
const ModuleProblem = require('../models/ModuleProblem');
const Problem = require('../models/Problem');
const ProblemReview = require('../models/ProblemReview');
const ProblemTag = require('../models/ProblemTag');
const Tag = require('../models/Tag');
const TestCase = require('../models/TestCase');
const Event = require('../models/Event');
const EventProblem = require('../models/EventProblem');
const EventRegistration = require('../models/EventRegistration');
const { runPythonCode } = require('../services/pythonRunner');

const ALLOWED_COURSE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const ALLOWED_CONTENT_TYPES = ['text', 'video'];
const ALLOWED_REVIEW_STATUSES = ['APPROVED', 'REVISION_NEEDED', 'REJECTED'];
const ALLOWED_EVENT_TYPES = ['CONTEST', 'CLASS_EXAM', 'TRAINING_CAMP'];
const ALLOWED_SCORING_TYPES = ['ICPC', 'IOI', 'PASS_FAIL'];

const sendBadRequest = (res, message) =>
  res.status(400).json({ success: false, data: null, message });

const sendNotFound = (res, message) =>
  res.status(404).json({ success: false, data: null, message });

// 1. Dashboard Statistik Admin
exports.getAdminDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const [totalUsers, totalCourses, pendingReviewCount, activeEventsCount] =
      await Promise.all([
        User.countDocuments({}),
        Course.countDocuments({}),
        Problem.countDocuments({ status: 'PENDING_REVIEW' }),
        Event.countDocuments({
          start_time: { $lte: now },
          end_time: { $gte: now },
        }),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        total_users: totalUsers,
        total_courses: totalCourses,
        pending_reviews: pendingReviewCount,
        active_events: activeEventsCount,
      },
      message: 'Statistik dashboard admin berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

// 2A. CRUD Courses
exports.getAdminCourses = async (req, res, next) => {
  try {
    const courses = await Course.find({}).sort({ created_at: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: courses,
      message: 'Daftar kursus admin berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.createCourse = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const level = String(req.body.level || '').trim();
    const description =
      req.body.description !== undefined && req.body.description !== null
        ? String(req.body.description).trim()
        : null;

    if (!title || !ALLOWED_COURSE_LEVELS.includes(level)) {
      return sendBadRequest(
        res,
        'Title dan level (Beginner, Intermediate, Advanced) wajib diisi.'
      );
    }

    const course_id =
      String(req.body.course_id || '').trim() ||
      `CRS${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const created = await Course.create({
      course_id,
      title,
      description,
      level,
      admin_id: req.admin.admin_id,
      created_at: new Date(),
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Kursus berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateCourse = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    const updates = {};

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return sendBadRequest(res, 'Title tidak boleh kosong.');
      updates.title = title;
    }
    if (req.body.description !== undefined) {
      updates.description =
        req.body.description !== null ? String(req.body.description).trim() : null;
    }
    if (req.body.level !== undefined) {
      const level = String(req.body.level).trim();
      if (!ALLOWED_COURSE_LEVELS.includes(level)) {
        return sendBadRequest(res, 'Level kursus tidak valid.');
      }
      updates.level = level;
    }

    const updated = await Course.findOneAndUpdate(
      { course_id: courseId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) return sendNotFound(res, 'Kursus tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Kursus berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteCourse = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    const deleted = await Course.findOneAndDelete({ course_id: courseId }).lean();
    if (!deleted) return sendNotFound(res, 'Kursus tidak ditemukan.');

    const modules = await Module.find({ course_id: courseId })
      .select('module_id -_id')
      .lean();
    const moduleIds = modules.map((m) => m.module_id);

    await Promise.all([
      Module.deleteMany({ course_id: courseId }),
      Enrollment.deleteMany({ course_id: courseId }),
      moduleIds.length
        ? Content.deleteMany({ module_id: { $in: moduleIds } })
        : Promise.resolve(),
      moduleIds.length
        ? ModuleProblem.deleteMany({ module_id: { $in: moduleIds } })
        : Promise.resolve(),
    ]);

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Kursus beserta modul terkait berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
};

// 2B. CRUD Modules
exports.getCourseModules = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    const course = await Course.findOne({ course_id: courseId }).lean();
    if (!course) return sendNotFound(res, 'Kursus tidak ditemukan.');

    const modules = await Module.find({ course_id: courseId })
      .sort({ order_index: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: modules,
      message: 'Daftar modul berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.createModule = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    const course = await Course.findOne({ course_id: courseId }).lean();
    if (!course) return sendNotFound(res, 'Kursus tidak ditemukan.');

    const title = String(req.body.title || '').trim();
    const order_index = Number.parseInt(req.body.order_index, 10);

    if (!title || !Number.isInteger(order_index) || order_index < 1) {
      return sendBadRequest(
        res,
        'Title dan order_index (integer >= 1) wajib diisi.'
      );
    }

    const module_id =
      String(req.body.module_id || '').trim() ||
      `MOD${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const created = await Module.create({
      module_id,
      course_id: courseId,
      title,
      order_index,
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Modul berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateModule = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    const moduleId = String(req.params.moduleId || '').trim();

    const filter = courseId
      ? { module_id: moduleId, course_id: courseId }
      : { module_id: moduleId };

    const updates = {};
    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return sendBadRequest(res, 'Title tidak boleh kosong.');
      updates.title = title;
    }
    if (req.body.order_index !== undefined) {
      const order_index = Number.parseInt(req.body.order_index, 10);
      if (!Number.isInteger(order_index) || order_index < 1) {
        return sendBadRequest(res, 'order_index harus integer >= 1.');
      }
      updates.order_index = order_index;
    }

    const updated = await Module.findOneAndUpdate(
      filter,
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) return sendNotFound(res, 'Modul tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Modul berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteModule = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    const moduleId = String(req.params.moduleId || '').trim();

    const filter = courseId
      ? { module_id: moduleId, course_id: courseId }
      : { module_id: moduleId };

    const deleted = await Module.findOneAndDelete(filter).lean();
    if (!deleted) return sendNotFound(res, 'Modul tidak ditemukan.');

    await Promise.all([
      Content.deleteMany({ module_id: moduleId }),
      ModuleProblem.deleteMany({ module_id: moduleId }),
    ]);

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Modul beserta materi terkait berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
};

// 2C. CRUD Contents
exports.getModuleContents = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const mod = await Module.findOne({ module_id: moduleId }).lean();
    if (!mod) return sendNotFound(res, 'Modul tidak ditemukan.');

    const contents = await Content.find({ module_id: moduleId })
      .sort({ order_index: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: contents,
      message: 'Daftar materi berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.createContent = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const mod = await Module.findOne({ module_id: moduleId }).lean();
    if (!mod) return sendNotFound(res, 'Modul tidak ditemukan.');

    const title = String(req.body.title || '').trim();
    const type = String(req.body.type || '').trim();
    const body_url = String(req.body.body_url || '').trim();
    const order_index = Number.parseInt(req.body.order_index, 10);

    if (
      !title ||
      !ALLOWED_CONTENT_TYPES.includes(type) ||
      !body_url ||
      !Number.isInteger(order_index) ||
      order_index < 1
    ) {
      return sendBadRequest(
        res,
        'Title, type (text/video), body_url, dan order_index (>= 1) wajib diisi.'
      );
    }

    const content_id =
      String(req.body.content_id || '').trim() ||
      `CNT${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const created = await Content.create({
      content_id,
      module_id: moduleId,
      title,
      type,
      body_url,
      order_index,
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Materi berhasil ditambahkan.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateContent = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const contentId = String(req.params.contentId || '').trim();

    const updates = {};
    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) return sendBadRequest(res, 'Title tidak boleh kosong.');
      updates.title = title;
    }
    if (req.body.type !== undefined) {
      const type = String(req.body.type).trim();
      if (!ALLOWED_CONTENT_TYPES.includes(type)) {
        return sendBadRequest(res, 'Type materi harus text atau video.');
      }
      updates.type = type;
    }
    if (req.body.body_url !== undefined) {
      const body_url = String(req.body.body_url).trim();
      if (!body_url) return sendBadRequest(res, 'body_url tidak boleh kosong.');
      updates.body_url = body_url;
    }
    if (req.body.order_index !== undefined) {
      const order_index = Number.parseInt(req.body.order_index, 10);
      if (!Number.isInteger(order_index) || order_index < 1) {
        return sendBadRequest(res, 'order_index harus integer >= 1.');
      }
      updates.order_index = order_index;
    }

    const updated = await Content.findOneAndUpdate(
      { content_id: contentId, module_id: moduleId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) return sendNotFound(res, 'Materi tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Materi berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteContent = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const contentId = String(req.params.contentId || '').trim();

    const deleted = await Content.findOneAndDelete({
      content_id: contentId,
      module_id: moduleId,
    }).lean();

    if (!deleted) return sendNotFound(res, 'Materi tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Materi berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
};

// 2D. CRUD ModuleProblems
exports.getModuleProblems = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const mod = await Module.findOne({ module_id: moduleId }).lean();
    if (!mod) return sendNotFound(res, 'Modul tidak ditemukan.');

    const mps = await ModuleProblem.find({ module_id: moduleId })
      .sort({ order_index: 1 })
      .lean();

    const problemIds = mps.map((mp) => mp.problem_id);
    const problems = problemIds.length
      ? await Problem.find({ problem_id: { $in: problemIds } })
          .select('problem_id title slug difficulty status -_id')
          .lean()
      : [];
    const probMap = new Map(problems.map((p) => [p.problem_id, p]));

    const data = mps.map((mp) => ({
      ...mp,
      problem: probMap.get(mp.problem_id) || null,
    }));

    return res.status(200).json({
      success: true,
      data,
      message: 'Daftar soal modul berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.addModuleProblem = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const problem_id = String(req.body.problem_id || '').trim();
    const order_index = Number.parseInt(req.body.order_index, 10);

    if (!problem_id || !Number.isInteger(order_index) || order_index < 1) {
      return sendBadRequest(
        res,
        'problem_id dan order_index (integer >= 1) wajib diisi.'
      );
    }

    const [mod, prob] = await Promise.all([
      Module.findOne({ module_id: moduleId }).lean(),
      Problem.findOne({ problem_id }).lean(),
    ]);

    if (!mod) return sendNotFound(res, 'Modul tidak ditemukan.');
    if (!prob) return sendNotFound(res, 'Soal tidak ditemukan.');

    const created = await ModuleProblem.create({
      module_id: moduleId,
      problem_id,
      order_index,
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Soal berhasil ditautkan ke modul.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateModuleProblem = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const problemId = String(req.params.problemId || '').trim();
    const order_index = Number.parseInt(req.body.order_index, 10);

    if (!Number.isInteger(order_index) || order_index < 1) {
      return sendBadRequest(res, 'order_index harus integer >= 1.');
    }

    const updated = await ModuleProblem.findOneAndUpdate(
      { module_id: moduleId, problem_id: problemId },
      { $set: { order_index } },
      { new: true }
    ).lean();

    if (!updated) return sendNotFound(res, 'Relasi soal modul tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Urutan soal modul berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteModuleProblem = async (req, res, next) => {
  try {
    const moduleId = String(req.params.moduleId || '').trim();
    const problemId = String(req.params.problemId || '').trim();

    const deleted = await ModuleProblem.findOneAndDelete({
      module_id: moduleId,
      problem_id: problemId,
    }).lean();

    if (!deleted) return sendNotFound(res, 'Relasi soal modul tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Soal berhasil dilepas dari modul.',
    });
  } catch (err) {
    next(err);
  }
};

// 3 & 4. Antrean Review Soal & Pengambilan Keputusan Review
async function buildProblemReviewPayload(problems) {
  if (problems.length === 0) return [];

  const problemIds = problems.map((p) => p.problem_id);
  const authorIds = [...new Set(problems.map((p) => p.author_id))];

  const [testCases, problemTags, authors, allTags] = await Promise.all([
    TestCase.find({ problem_id: { $in: problemIds } }).lean(),
    ProblemTag.find({ problem_id: { $in: problemIds } }).lean(),
    User.find({ user_id: { $in: authorIds } })
      .select('user_id username -_id')
      .lean(),
    Tag.find({}).lean(),
  ]);

  const tcByProb = new Map();
  testCases.forEach((tc) => {
    if (!tcByProb.has(tc.problem_id)) tcByProb.set(tc.problem_id, []);
    tcByProb.get(tc.problem_id).push(tc);
  });

  const tagById = new Map(allTags.map((t) => [t.tag_id, t]));
  const tagsByProb = new Map();
  problemTags.forEach((pt) => {
    if (!tagsByProb.has(pt.problem_id)) tagsByProb.set(pt.problem_id, []);
    const tagInfo = tagById.get(pt.tag_id);
    tagsByProb.get(pt.problem_id).push({
      problem_id: pt.problem_id,
      tag_id: pt.tag_id,
      name: tagInfo ? tagInfo.name : null,
      slug: tagInfo ? tagInfo.slug : null,
    });
  });

  const authorMap = new Map(authors.map((a) => [a.user_id, a.username]));

  return problems.map((p) => ({
    ...p,
    author_username: authorMap.get(p.author_id) || p.author_id,
    test_cases: tcByProb.get(p.problem_id) || [],
    problem_tags: tagsByProb.get(p.problem_id) || [],
  }));
}

exports.getPendingReviews = async (req, res, next) => {
  try {
    const problems = await Problem.find({ status: 'PENDING_REVIEW' })
      .sort({ created_at: 1 })
      .lean();

    const data = await buildProblemReviewPayload(problems);

    return res.status(200).json({
      success: true,
      data,
      message: 'Antrean review soal berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getReviewDetail = async (req, res, next) => {
  try {
    const problemId = String(req.params.problemId || '').trim();
    const problem = await Problem.findOne({ problem_id: problemId }).lean();
    if (!problem) return sendNotFound(res, 'Soal tidak ditemukan.');

    const [enriched] = await buildProblemReviewPayload([problem]);
    const reviewHistory = await ProblemReview.find({ problem_id: problemId })
      .sort({ reviewed_at: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        ...enriched,
        review_history: reviewHistory,
      },
      message: 'Detail review soal berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.submitProblemReview = async (req, res, next) => {
  try {
    const problemId = String(req.params.problemId || '').trim();
    const review_status = String(req.body.review_status || '').trim();
    const feedback_notes =
      req.body.feedback_notes !== undefined && req.body.feedback_notes !== null
        ? String(req.body.feedback_notes).trim()
        : null;

    if (!ALLOWED_REVIEW_STATUSES.includes(review_status)) {
      return sendBadRequest(
        res,
        'review_status harus APPROVED, REVISION_NEEDED, atau REJECTED.'
      );
    }

    const problem = await Problem.findOne({ problem_id: problemId }).lean();
    if (!problem) return sendNotFound(res, 'Soal tidak ditemukan.');

    const latestReview = await ProblemReview.findOne({})
      .sort({ review_id: -1 })
      .select('review_id -_id')
      .lean();
    const review_id = (latestReview?.review_id || 0) + 1;

    const review = await ProblemReview.create({
      review_id,
      problem_id: problemId,
      admin_id: req.admin.admin_id,
      review_status,
      feedback_notes,
      reviewed_at: new Date(),
    });

    const problemUpdates = {};
    if (review_status === 'APPROVED') {
      problemUpdates.status = 'PUBLISHED';
      problemUpdates.published_at = new Date();
    } else if (review_status === 'REVISION_NEEDED') {
      problemUpdates.status = 'DRAFT';
    } else {
      problemUpdates.status = 'ARCHIVED';
    }

    const updatedProblem = await Problem.findOneAndUpdate(
      { problem_id: problemId },
      { $set: problemUpdates },
      { new: true }
    ).lean();

    return res.status(201).json({
      success: true,
      data: {
        review,
        problem: updatedProblem,
      },
      message: `Keputusan review (${review_status}) berhasil disimpan.`,
    });
  } catch (err) {
    next(err);
  }
};

exports.testRunReviewProblem = async (req, res, next) => {
  try {
    const problemId = String(req.params.problemId || '').trim();
    const source_code = String(req.body.source_code || '');

    if (!source_code.trim()) {
      return sendBadRequest(res, 'source_code wajib diisi untuk uji coba.');
    }

    const problem = await Problem.findOne({ problem_id: problemId }).lean();
    if (!problem) return sendNotFound(res, 'Soal tidak ditemukan.');

    const testCases = await TestCase.find({ problem_id: problemId }).lean();
    if (testCases.length === 0) {
      return sendBadRequest(res, 'Soal ini belum memiliki test case.');
    }

    let passed = 0;
    const results = [];
    for (const tc of testCases) {
      const runResult = await runPythonCode({
        source_code,
        input_data: tc.input_data,
        time_limit_ms: problem.time_limit_ms,
      });

      const norm = (s) => String(s || '').replace(/\r\n/g, '\n').trim();
      let status = runResult.status;
      if (status === 'OK') {
        status =
          norm(runResult.stdout) === norm(tc.expected_output)
            ? 'Accepted'
            : 'Wrong Answer';
      }
      if (status === 'Accepted') passed += 1;

      results.push({
        test_case_id: tc.test_case_id,
        is_sample: tc.is_sample,
        status,
        execution_time: runResult.execution_time,
        stdout: runResult.stdout,
        expected_output: tc.expected_output,
        stderr: runResult.stderr,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        passed_test_cases: passed,
        total_test_cases: testCases.length,
        results,
      },
      message: 'Uji coba kode pada seluruh test case selesai.',
    });
  } catch (err) {
    next(err);
  }
};

// 5. CRUD Events, Manajemen EventProblem, dan Finalize Rating
exports.getAdminEvents = async (req, res, next) => {
  try {
    const events = await Event.find({}).sort({ start_time: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: events,
      message: 'Daftar event admin berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.createEvent = async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const slug = String(req.body.slug || '').toLowerCase().trim();
    const event_type = String(req.body.event_type || '').trim();
    const scoring_type = String(req.body.scoring_type || '').trim();
    const start_time = req.body.start_time ? new Date(req.body.start_time) : null;
    const end_time = req.body.end_time ? new Date(req.body.end_time) : null;
    const freeze_time = req.body.freeze_time ? new Date(req.body.freeze_time) : null;
    const is_rated = Boolean(req.body.is_rated);
    const description =
      req.body.description !== undefined && req.body.description !== null
        ? String(req.body.description).trim()
        : null;

    if (
      !title ||
      !slug ||
      !ALLOWED_EVENT_TYPES.includes(event_type) ||
      !ALLOWED_SCORING_TYPES.includes(scoring_type) ||
      !start_time ||
      Number.isNaN(start_time.getTime()) ||
      !end_time ||
      Number.isNaN(end_time.getTime())
    ) {
      return sendBadRequest(
        res,
        'title, slug, event_type, scoring_type, start_time, dan end_time wajib diisi dengan valid.'
      );
    }

    if (end_time <= start_time) {
      return sendBadRequest(res, 'end_time harus lebih besar dari start_time.');
    }

    const event_id =
      String(req.body.event_id || '').trim() ||
      `EVT${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const created = await Event.create({
      event_id,
      title,
      slug,
      description,
      event_type,
      scoring_type,
      start_time,
      end_time,
      freeze_time:
        freeze_time && !Number.isNaN(freeze_time.getTime()) ? freeze_time : null,
      is_rated,
      admin_id: req.admin.admin_id,
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Event berhasil dibuat.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const updates = {};

    if (req.body.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body.slug !== undefined) {
      updates.slug = String(req.body.slug).toLowerCase().trim();
    }
    if (req.body.description !== undefined) {
      updates.description =
        req.body.description !== null ? String(req.body.description).trim() : null;
    }
    if (req.body.event_type !== undefined) {
      const event_type = String(req.body.event_type).trim();
      if (!ALLOWED_EVENT_TYPES.includes(event_type)) {
        return sendBadRequest(res, 'event_type tidak valid.');
      }
      updates.event_type = event_type;
    }
    if (req.body.scoring_type !== undefined) {
      const scoring_type = String(req.body.scoring_type).trim();
      if (!ALLOWED_SCORING_TYPES.includes(scoring_type)) {
        return sendBadRequest(res, 'scoring_type tidak valid.');
      }
      updates.scoring_type = scoring_type;
    }
    if (req.body.start_time !== undefined) {
      const st = new Date(req.body.start_time);
      if (Number.isNaN(st.getTime())) return sendBadRequest(res, 'start_time tidak valid.');
      updates.start_time = st;
    }
    if (req.body.end_time !== undefined) {
      const et = new Date(req.body.end_time);
      if (Number.isNaN(et.getTime())) return sendBadRequest(res, 'end_time tidak valid.');
      updates.end_time = et;
    }
    if (req.body.freeze_time !== undefined) {
      if (req.body.freeze_time === null || req.body.freeze_time === '') {
        updates.freeze_time = null;
      } else {
        const ft = new Date(req.body.freeze_time);
        if (Number.isNaN(ft.getTime())) return sendBadRequest(res, 'freeze_time tidak valid.');
        updates.freeze_time = ft;
      }
    }
    if (req.body.is_rated !== undefined) {
      updates.is_rated = Boolean(req.body.is_rated);
    }

    const updated = await Event.findOneAndUpdate(
      { event_id: eventId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) return sendNotFound(res, 'Event tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Event berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const deleted = await Event.findOneAndDelete({ event_id: eventId }).lean();
    if (!deleted) return sendNotFound(res, 'Event tidak ditemukan.');

    await Promise.all([
      EventProblem.deleteMany({ event_id: eventId }),
      EventRegistration.deleteMany({ event_id: eventId }),
    ]);

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Event beserta soal & pendaftaran terkait berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getEventProblems = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const event = await Event.findOne({ event_id: eventId }).lean();
    if (!event) return sendNotFound(res, 'Event tidak ditemukan.');

    const eps = await EventProblem.find({ event_id: eventId })
      .sort({ problem_letter: 1 })
      .lean();
    const problemIds = eps.map((ep) => ep.problem_id);
    const problems = problemIds.length
      ? await Problem.find({ problem_id: { $in: problemIds } })
          .select('problem_id title slug difficulty status -_id')
          .lean()
      : [];
    const probMap = new Map(problems.map((p) => [p.problem_id, p]));

    const data = eps.map((ep) => ({
      ...ep,
      problem: probMap.get(ep.problem_id) || null,
    }));

    return res.status(200).json({
      success: true,
      data,
      message: 'Daftar soal event berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.addEventProblem = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const problem_id = String(req.body.problem_id || '').trim();
    const problem_letter = String(req.body.problem_letter || '').trim().toUpperCase();
    const max_score = Number.parseInt(req.body.max_score, 10);

    if (
      !problem_id ||
      !problem_letter ||
      !Number.isInteger(max_score) ||
      max_score < 1
    ) {
      return sendBadRequest(
        res,
        'problem_id, problem_letter, dan max_score (integer >= 1) wajib diisi.'
      );
    }

    const [event, prob] = await Promise.all([
      Event.findOne({ event_id: eventId }).lean(),
      Problem.findOne({ problem_id }).lean(),
    ]);

    if (!event) return sendNotFound(res, 'Event tidak ditemukan.');
    if (!prob) return sendNotFound(res, 'Soal tidak ditemukan.');

    const created = await EventProblem.create({
      event_id: eventId,
      problem_id,
      problem_letter,
      max_score,
    });

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Soal berhasil ditambahkan ke event.',
    });
  } catch (err) {
    next(err);
  }
};

exports.updateEventProblem = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const problemId = String(req.params.problemId || '').trim();
    const updates = {};

    if (req.body.problem_letter !== undefined) {
      const letter = String(req.body.problem_letter).trim().toUpperCase();
      if (!letter) return sendBadRequest(res, 'problem_letter tidak boleh kosong.');
      updates.problem_letter = letter;
    }
    if (req.body.max_score !== undefined) {
      const max_score = Number.parseInt(req.body.max_score, 10);
      if (!Number.isInteger(max_score) || max_score < 1) {
        return sendBadRequest(res, 'max_score harus integer >= 1.');
      }
      updates.max_score = max_score;
    }

    const updated = await EventProblem.findOneAndUpdate(
      { event_id: eventId, problem_id: problemId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) return sendNotFound(res, 'Soal event tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Soal event berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteEventProblem = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const problemId = String(req.params.problemId || '').trim();

    const deleted = await EventProblem.findOneAndDelete({
      event_id: eventId,
      problem_id: problemId,
    }).lean();

    if (!deleted) return sendNotFound(res, 'Soal event tidak ditemukan.');

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Soal berhasil dihapus dari event.',
    });
  } catch (err) {
    next(err);
  }
};

exports.finalizeEventRating = async (req, res, next) => {
  try {
    const eventId = String(req.params.eventId || '').trim();
    const event = await Event.findOne({ event_id: eventId }).lean();
    if (!event) return sendNotFound(res, 'Event tidak ditemukan.');

    if (!event.is_rated) {
      return sendBadRequest(res, 'Event ini bukan event rated.');
    }

    if (new Date() < new Date(event.end_time)) {
      return sendBadRequest(
        res,
        'Rating hanya dapat difinalisasi setelah event berakhir.'
      );
    }

    const registrations = await EventRegistration.find({ event_id: eventId })
      .sort({ problems_solved: -1, total_penalty: 1, total_score: -1 })
      .lean();

    if (registrations.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        message: 'Tidak ada peserta terdaftar pada event ini.',
      });
    }

    const totalParticipants = registrations.length;
    const avgRating =
      registrations.reduce((sum, r) => sum + (Number(r.rating_before) || 1200), 0) /
      totalParticipants;

    const results = [];

    for (let index = 0; index < totalParticipants; index += 1) {
      const reg = registrations[index];
      const ratingBefore = Number(reg.rating_before) || 1200;

      let delta = 0;
      if (totalParticipants > 1) {
        const expectedScore =
          1 / (1 + Math.pow(10, (avgRating - ratingBefore) / 400));
        const actualRankScore =
          (totalParticipants - 1 - index) / (totalParticipants - 1);
        const solvedBonus = reg.problems_solved > 0 ? 15 : -10;
        delta = Math.round(64 * (actualRankScore - expectedScore) + solvedBonus);
      } else if (reg.problems_solved > 0) {
        delta = 15;
      }

      const ratingAfter = Math.max(0, Math.round(ratingBefore + delta));

      await EventRegistration.updateOne(
        { event_id: eventId, user_id: reg.user_id },
        { $set: { rating_after: ratingAfter } }
      );

      const user = await User.findOne({ user_id: reg.user_id })
        .select('max_rating -_id')
        .lean();
      const newMaxRating = Math.max(Number(user?.max_rating) || 0, ratingAfter);

      await User.updateOne(
        { user_id: reg.user_id },
        { $set: { rating: ratingAfter, max_rating: newMaxRating } }
      );

      results.push({
        user_id: reg.user_id,
        rank: index + 1,
        rating_before: ratingBefore,
        rating_after: ratingAfter,
        delta: ratingAfter - ratingBefore,
      });
    }

    return res.status(200).json({
      success: true,
      data: results,
      message: 'Finalisasi rating event berhasil diselesaikan.',
    });
  } catch (err) {
    next(err);
  }
};
