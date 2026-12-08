const jwt = require('jsonwebtoken');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Content = require('../models/Content');
const Enrollment = require('../models/Enrollment');
const ModuleProblem = require('../models/ModuleProblem');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const Event = require('../models/Event');

const ALLOWED_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const extractOptionalUserId = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return null;
  }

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

exports.getCourses = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.level !== undefined && String(req.query.level).trim() !== '') {
      const level = String(req.query.level).trim();
      if (!ALLOWED_LEVELS.includes(level)) {
        return res.status(400).json({
          success: false,
          data: null,
          message: 'Parameter level tidak valid. Gunakan Beginner, Intermediate, atau Advanced.',
        });
      }
      filter.level = level;
    }

    const courses = await Course.find(filter).sort({ created_at: -1 }).lean();

    const optionalUserId = extractOptionalUserId(req);
    const enrollmentMap = new Map();

    if (optionalUserId && courses.length > 0) {
      const courseIds = courses.map((c) => c.course_id);
      const enrollments = await Enrollment.find({
        user_id: optionalUserId,
        course_id: { $in: courseIds },
      }).lean();

      enrollments.forEach((enr) => {
        enrollmentMap.set(enr.course_id, enr);
      });
    }

    const enrichedCourses = courses.map((course) => {
      const enrollment = enrollmentMap.get(course.course_id);
      return {
        ...course,
        is_enrolled: Boolean(enrollment),
        progress_percentage: enrollment ? enrollment.progress_percentage : null,
      };
    });

    return res.status(200).json({
      success: true,
      data: enrichedCourses,
      message: 'Daftar kursus berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getCourseDetail = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    if (!courseId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'ID kursus wajib disertakan.',
      });
    }

    const course = await Course.findOne({ course_id: courseId }).lean();
    if (!course) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Kursus tidak ditemukan.',
      });
    }

    const modules = await Module.find({ course_id: courseId })
      .sort({ order_index: 1 })
      .lean();

    const moduleIds = modules.map((m) => m.module_id);

    const [contents, moduleProblems] = moduleIds.length
      ? await Promise.all([
          Content.find({ module_id: { $in: moduleIds } })
            .select('content_id module_id title type order_index -_id')
            .sort({ order_index: 1 })
            .lean(),
          ModuleProblem.find({ module_id: { $in: moduleIds } })
            .sort({ order_index: 1 })
            .lean(),
        ])
      : [[], []];

    const contentsByModule = new Map();
    contents.forEach((c) => {
      if (!contentsByModule.has(c.module_id)) {
        contentsByModule.set(c.module_id, []);
      }
      contentsByModule.get(c.module_id).push(c);
    });

    const problemsByModule = new Map();
    moduleProblems.forEach((mp) => {
      if (!problemsByModule.has(mp.module_id)) {
        problemsByModule.set(mp.module_id, []);
      }
      problemsByModule.get(mp.module_id).push(mp);
    });

    const optionalUserId = extractOptionalUserId(req);
    const enrollment = optionalUserId
      ? await Enrollment.findOne({
          user_id: optionalUserId,
          course_id: courseId,
        }).lean()
      : null;

    const structuredModules = modules.map((mod) => ({
      ...mod,
      contents_preview: contentsByModule.get(mod.module_id) || [],
      module_problems: problemsByModule.get(mod.module_id) || [],
    }));

    return res.status(200).json({
      success: true,
      data: {
        course: {
          ...course,
          is_enrolled: Boolean(enrollment),
          progress_percentage: enrollment ? enrollment.progress_percentage : null,
        },
        modules: structuredModules,
      },
      message: 'Detail kursus berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.enrollCourse = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    if (!courseId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'ID kursus wajib disertakan.',
      });
    }

    const course = await Course.findOne({ course_id: courseId }).lean();
    if (!course) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Kursus tidak ditemukan.',
      });
    }

    const existingEnrollment = await Enrollment.findOne({
      user_id: req.user.user_id,
      course_id: courseId,
    }).lean();

    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Anda sudah terdaftar pada kursus ini.',
      });
    }

    const enrollment_id = `ENR${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const newEnrollment = await Enrollment.create({
      enrollment_id,
      user_id: req.user.user_id,
      course_id: courseId,
      progress_percentage: 0,
      enrolled_at: new Date(),
    });

    return res.status(201).json({
      success: true,
      data: newEnrollment,
      message: 'Berhasil mendaftar ke kursus.',
    });
  } catch (err) {
    next(err);
  }
};

exports.learnCourse = async (req, res, next) => {
  try {
    const courseId = String(req.params.courseId || '').trim();
    if (!courseId) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'ID kursus wajib disertakan.',
      });
    }

    const course = await Course.findOne({ course_id: courseId }).lean();
    if (!course) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Kursus tidak ditemukan.',
      });
    }

    const enrollment = await Enrollment.findOne({
      user_id: req.user.user_id,
      course_id: courseId,
    }).lean();

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        data: null,
        message: 'Anda harus mendaftar ke kursus ini terlebih dahulu.',
      });
    }

    const modules = await Module.find({ course_id: courseId })
      .sort({ order_index: 1 })
      .lean();

    const moduleIds = modules.map((m) => m.module_id);

    const [contents, moduleProblems] = moduleIds.length
      ? await Promise.all([
          Content.find({ module_id: { $in: moduleIds } })
            .sort({ order_index: 1 })
            .lean(),
          ModuleProblem.find({ module_id: { $in: moduleIds } })
            .sort({ order_index: 1 })
            .lean(),
        ])
      : [[], []];

    const problemIds = [...new Set(moduleProblems.map((mp) => mp.problem_id))];
    const publishedProblems = problemIds.length
      ? await Problem.find({
          problem_id: { $in: problemIds },
          status: 'PUBLISHED',
        })
          .select('problem_id title slug difficulty time_limit_ms memory_limit_mb status -_id')
          .lean()
      : [];

    const problemMap = new Map(
      publishedProblems.map((p) => [p.problem_id, p])
    );

    const contentsByModule = new Map();
    contents.forEach((c) => {
      if (!contentsByModule.has(c.module_id)) {
        contentsByModule.set(c.module_id, []);
      }
      contentsByModule.get(c.module_id).push(c);
    });

    const problemsByModule = new Map();
    moduleProblems.forEach((mp) => {
      const problemDetail = problemMap.get(mp.problem_id);
      if (!problemDetail) return;

      if (!problemsByModule.has(mp.module_id)) {
        problemsByModule.set(mp.module_id, []);
      }
      problemsByModule.get(mp.module_id).push({
        order_index: mp.order_index,
        ...problemDetail,
      });
    });

    const learningModules = modules.map((mod) => ({
      ...mod,
      contents: contentsByModule.get(mod.module_id) || [],
      problems: problemsByModule.get(mod.module_id) || [],
    }));

    return res.status(200).json({
      success: true,
      data: {
        course,
        enrollment,
        modules: learningModules,
      },
      message: 'Materi pembelajaran kursus berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.user_id;
    const now = new Date();

    const [enrollments, recentSubmissions, upcomingEvents] = await Promise.all([
      Enrollment.find({ user_id: userId }).sort({ enrolled_at: -1 }).lean(),
      Submission.find({ user_id: userId })
        .sort({ submitted_at: -1 })
        .limit(5)
        .select(
          'submission_id problem_id event_id status execution_time memory_used passed_test_cases total_test_cases submitted_at -_id'
        )
        .lean(),
      Event.find({ end_time: { $gte: now } })
        .sort({ start_time: 1 })
        .limit(5)
        .lean(),
    ]);

    const enrolledCourseIds = enrollments.map((e) => e.course_id);
    const courses = enrolledCourseIds.length
      ? await Course.find({ course_id: { $in: enrolledCourseIds } }).lean()
      : [];
    const courseMap = new Map(courses.map((c) => [c.course_id, c]));

    const activeCourses = enrollments.map((enr) => {
      const course = courseMap.get(enr.course_id) || null;
      return {
        enrollment_id: enr.enrollment_id,
        course_id: enr.course_id,
        progress_percentage: enr.progress_percentage,
        enrolled_at: enr.enrolled_at,
        title: course ? course.title : null,
        description: course ? course.description : null,
        level: course ? course.level : null,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        profile: {
          user_id: req.user.user_id,
          username: req.user.username,
          email: req.user.email,
          bio: req.user.bio ?? null,
          rating: req.user.rating,
          max_rating: req.user.max_rating,
          created_at: req.user.created_at,
        },
        active_courses: activeCourses,
        recent_submissions: recentSubmissions,
        upcoming_events: upcomingEvents,
      },
      message: 'Ringkasan dashboard berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};
