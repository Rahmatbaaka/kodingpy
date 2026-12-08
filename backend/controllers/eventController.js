const jwt = require('jsonwebtoken');
const Event = require('../models/Event');
const EventProblem = require('../models/EventProblem');
const EventRegistration = require('../models/EventRegistration');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const User = require('../models/User');

const extractOptionalAuth = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

exports.getEvents = async (req, res, next) => {
  try {
    const now = new Date();
    const events = await Event.find({}).sort({ start_time: 1 }).lean();

    const ongoing = [];
    const upcoming = [];
    const finished = [];

    events.forEach((ev) => {
      const start = new Date(ev.start_time);
      const end = new Date(ev.end_time);
      if (start <= now && end >= now) {
        ongoing.push(ev);
      } else if (start > now) {
        upcoming.push(ev);
      } else {
        finished.push(ev);
      }
    });

    return res.status(200).json({
      success: true,
      data: { ongoing, upcoming, finished },
      message: 'Daftar event berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getEventBySlug = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Slug event wajib disertakan.',
      });
    }

    const event = await Event.findOne({ slug }).lean();
    if (!event) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Event tidak ditemukan.',
      });
    }

    const auth = extractOptionalAuth(req);
    const isAdmin = auth?.role === 'admin';
    const hasStarted = new Date() >= new Date(event.start_time);

    let joinedProblems = [];
    if (hasStarted || isAdmin) {
      const eventProblems = await EventProblem.find({ event_id: event.event_id })
        .sort({ problem_letter: 1 })
        .lean();

      const problemIds = eventProblems.map((ep) => ep.problem_id);
      const problems = problemIds.length
        ? await Problem.find({
            problem_id: { $in: problemIds },
            status: 'PUBLISHED',
          })
            .select('problem_id title slug difficulty time_limit_ms memory_limit_mb -_id')
            .lean()
        : [];

      const problemMap = new Map(problems.map((p) => [p.problem_id, p]));
      joinedProblems = eventProblems
        .filter((ep) => problemMap.has(ep.problem_id))
        .map((ep) => {
          const prob = problemMap.get(ep.problem_id);
          return {
            event_id: ep.event_id,
            problem_id: ep.problem_id,
            problem_letter: ep.problem_letter,
            max_score: ep.max_score,
            title: prob.title,
            slug: prob.slug,
            difficulty: prob.difficulty,
          };
        });
    }

    let isRegistered = false;
    if (auth?.user_id && auth?.role !== 'admin') {
      const reg = await EventRegistration.findOne({
        event_id: event.event_id,
        user_id: String(auth.user_id),
      }).lean();
      isRegistered = Boolean(reg);
    }

    return res.status(200).json({
      success: true,
      data: {
        event: {
          ...event,
          is_registered: isRegistered,
        },
        problems: joinedProblems,
      },
      message: 'Detail event berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.registerEvent = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Slug event wajib disertakan.',
      });
    }

    const event = await Event.findOne({ slug }).lean();
    if (!event) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Event tidak ditemukan.',
      });
    }

    if (new Date() > new Date(event.end_time)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Pendaftaran ditutup karena event sudah berakhir.',
      });
    }

    const existing = await EventRegistration.findOne({
      event_id: event.event_id,
      user_id: req.user.user_id,
    }).lean();

    if (existing) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Anda sudah terdaftar pada event ini.',
      });
    }

    const currentUser = await User.findOne({ user_id: req.user.user_id })
      .select('rating -_id')
      .lean();
    const rating_before = Number(currentUser?.rating ?? req.user.rating ?? 1200);

    const registration = await EventRegistration.create({
      event_id: event.event_id,
      user_id: req.user.user_id,
      rating_before,
      rating_after: rating_before,
      total_score: 0,
      total_penalty: 0,
      problems_solved: 0,
      registered_at: new Date(),
    });

    return res.status(201).json({
      success: true,
      data: registration,
      message: 'Berhasil mendaftar ke event.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getEventStandings = async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').toLowerCase().trim();
    if (!slug) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Slug event wajib disertakan.',
      });
    }

    const event = await Event.findOne({ slug }).lean();
    if (!event) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Event tidak ditemukan.',
      });
    }

    const now = new Date();
    const auth = extractOptionalAuth(req);
    const isAdmin = auth?.role === 'admin';
    const isFrozen = Boolean(
      event.freeze_time &&
        now >= new Date(event.freeze_time) &&
        now < new Date(event.end_time)
    );

    const registrations = await EventRegistration.find({
      event_id: event.event_id,
    })
      .sort({ problems_solved: -1, total_penalty: 1, total_score: -1 })
      .lean();

    const userIds = registrations.map((r) => r.user_id);
    const users = userIds.length
      ? await User.find({ user_id: { $in: userIds } })
          .select('user_id username rating -_id')
          .lean()
      : [];
    const userMap = new Map(users.map((u) => [u.user_id, u]));

    let standings = [];

    if (isFrozen && !isAdmin) {
      const eventProblems = await EventProblem.find({
        event_id: event.event_id,
      }).lean();
      const problemMaxScore = new Map(
        eventProblems.map((ep) => [ep.problem_id, ep.max_score])
      );

      const frozenSubs = await Submission.find({
        event_id: event.event_id,
        submitted_at: { $lte: new Date(event.freeze_time) },
      })
        .sort({ submitted_at: 1 })
        .lean();

      const subsByUser = new Map();
      frozenSubs.forEach((s) => {
        if (!subsByUser.has(s.user_id)) subsByUser.set(s.user_id, []);
        subsByUser.get(s.user_id).push(s);
      });

      standings = registrations.map((reg) => {
        const userSubs = subsByUser.get(reg.user_id) || [];
        let total_score = 0;
        let total_penalty = 0;
        let problems_solved = 0;

        const subsByProb = new Map();
        userSubs.forEach((s) => {
          if (!subsByProb.has(s.problem_id)) subsByProb.set(s.problem_id, []);
          subsByProb.get(s.problem_id).push(s);
        });

        subsByProb.forEach((pSubs, pid) => {
          const maxScore = problemMaxScore.get(pid) || 100;
          if (event.scoring_type === 'ICPC') {
            let wrong = 0;
            for (const s of pSubs) {
              if (s.status === 'Accepted') {
                problems_solved += 1;
                total_score += 1;
                const mins = Math.max(
                  0,
                  Math.floor(
                    (new Date(s.submitted_at) - new Date(event.start_time)) / 60000
                  )
                );
                total_penalty += mins + wrong * 20;
                break;
              }
              wrong += 1;
            }
          } else if (event.scoring_type === 'IOI') {
            let best = 0;
            let solved = false;
            for (const s of pSubs) {
              if (s.status === 'Accepted') solved = true;
              const ratio =
                s.total_test_cases > 0
                  ? s.passed_test_cases / s.total_test_cases
                  : 0;
              best = Math.max(best, Math.round(ratio * maxScore));
            }
            if (solved) problems_solved += 1;
            total_score += best;
          } else if (pSubs.some((s) => s.status === 'Accepted')) {
            problems_solved += 1;
            total_score += maxScore;
          }
        });

        const u = userMap.get(reg.user_id);
        return {
          user_id: reg.user_id,
          username: u ? u.username : reg.user_id,
          total_score,
          total_penalty,
          problems_solved,
          rating_before: reg.rating_before,
        };
      });
    } else {
      standings = registrations.map((reg) => {
        const u = userMap.get(reg.user_id);
        return {
          user_id: reg.user_id,
          username: u ? u.username : reg.user_id,
          total_score: reg.total_score,
          total_penalty: reg.total_penalty,
          problems_solved: reg.problems_solved,
          rating_before: reg.rating_before,
        };
      });
    }

    standings.sort((a, b) => {
      if (b.problems_solved !== a.problems_solved) {
        return b.problems_solved - a.problems_solved;
      }
      if (a.total_penalty !== b.total_penalty) {
        return a.total_penalty - b.total_penalty;
      }
      return b.total_score - a.total_score;
    });

    return res.status(200).json({
      success: true,
      data: {
        event,
        is_frozen: isFrozen && !isAdmin,
        standings,
      },
      message: 'Standings event berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};
