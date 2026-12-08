const Problem = require('../models/Problem');
const TestCase = require('../models/TestCase');
const Submission = require('../models/Submission');
const ModuleProblem = require('../models/ModuleProblem');
const Module = require('../models/Module');
const Enrollment = require('../models/Enrollment');
const Event = require('../models/Event');
const EventProblem = require('../models/EventProblem');
const EventRegistration = require('../models/EventRegistration');
const { runPythonCode } = require('../services/pythonRunner');

function normalizeOutput(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .trim();
}

async function evaluateTestCases({ source_code, testCases, time_limit_ms }) {
  let passedCount = 0;
  let maxExecutionTime = 0;
  let maxMemoryUsed = 0;
  let finalStatus = 'Accepted';
  const results = [];

  for (const tc of testCases) {
    const runResult = await runPythonCode({
      source_code,
      input_data: tc.input_data,
      time_limit_ms,
    });

    if (runResult.execution_time > maxExecutionTime) {
      maxExecutionTime = runResult.execution_time;
    }
    if (runResult.memory_used > maxMemoryUsed) {
      maxMemoryUsed = runResult.memory_used;
    }

    let caseStatus = 'Accepted';
    if (runResult.status === 'Time Limit Exceeded') {
      caseStatus = 'Time Limit Exceeded';
    } else if (runResult.status === 'Runtime Error') {
      caseStatus = 'Runtime Error';
    } else if (
      normalizeOutput(runResult.stdout) !== normalizeOutput(tc.expected_output)
    ) {
      caseStatus = 'Wrong Answer';
    }

    if (caseStatus === 'Accepted') {
      passedCount += 1;
    } else if (finalStatus === 'Accepted') {
      finalStatus = caseStatus;
    }

    results.push({
      test_case_id: tc.test_case_id,
      status: caseStatus,
      execution_time: runResult.execution_time,
      stdout: tc.is_sample ? runResult.stdout : undefined,
      expected_output: tc.is_sample ? tc.expected_output : undefined,
      stderr: tc.is_sample ? runResult.stderr : undefined,
    });
  }

  return {
    finalStatus,
    passedCount,
    totalCount: testCases.length,
    execution_time: maxExecutionTime,
    memory_used: maxMemoryUsed,
    results,
  };
}

async function recalculateCourseProgress(userId, problemId) {
  const linkedModuleProblems = await ModuleProblem.find({
    problem_id: problemId,
  }).lean();
  if (linkedModuleProblems.length === 0) return;

  const moduleIds = [...new Set(linkedModuleProblems.map((mp) => mp.module_id))];
  const modules = await Module.find({ module_id: { $in: moduleIds } }).lean();
  const courseIds = [...new Set(modules.map((m) => m.course_id))];
  if (courseIds.length === 0) return;

  const enrollments = await Enrollment.find({
    user_id: userId,
    course_id: { $in: courseIds },
  }).lean();

  for (const enrollment of enrollments) {
    const courseModules = await Module.find({
      course_id: enrollment.course_id,
    }).lean();
    const cModuleIds = courseModules.map((m) => m.module_id);
    const cModuleProblems = await ModuleProblem.find({
      module_id: { $in: cModuleIds },
    }).lean();

    const uniqueProblemIds = [
      ...new Set(cModuleProblems.map((mp) => mp.problem_id)),
    ];
    if (uniqueProblemIds.length === 0) continue;

    const acceptedSubs = await Submission.find({
      user_id: userId,
      problem_id: { $in: uniqueProblemIds },
      status: 'Accepted',
    })
      .select('problem_id -_id')
      .lean();

    const acceptedProblemSet = new Set(acceptedSubs.map((s) => s.problem_id));
    const progress_percentage = Math.min(
      100,
      Math.round((acceptedProblemSet.size / uniqueProblemIds.length) * 100)
    );

    await Enrollment.updateOne(
      { enrollment_id: enrollment.enrollment_id },
      { $set: { progress_percentage } }
    );
  }
}

async function recalculateEventRegistration(userId, eventId) {
  const now = new Date();
  const event = await Event.findOne({ event_id: eventId }).lean();
  if (!event) return;
  if (now < new Date(event.start_time) || now > new Date(event.end_time)) return;

  const registration = await EventRegistration.findOne({
    event_id: eventId,
    user_id: userId,
  }).lean();
  if (!registration) return;

  const [eventProblems, userSubs] = await Promise.all([
    EventProblem.find({ event_id: eventId }).lean(),
    Submission.find({
      event_id: eventId,
      user_id: userId,
      submitted_at: { $gte: new Date(event.start_time), $lte: new Date(event.end_time) },
    })
      .sort({ submitted_at: 1 })
      .lean(),
  ]);

  const maxScoreMap = new Map(eventProblems.map((ep) => [ep.problem_id, ep.max_score]));
  const subsByProb = new Map();
  userSubs.forEach((s) => {
    if (!maxScoreMap.has(s.problem_id)) return;
    if (!subsByProb.has(s.problem_id)) subsByProb.set(s.problem_id, []);
    subsByProb.get(s.problem_id).push(s);
  });

  let total_score = 0;
  let total_penalty = 0;
  let problems_solved = 0;

  subsByProb.forEach((pSubs, pid) => {
    const maxScore = maxScoreMap.get(pid) || 100;
    if (event.scoring_type === 'ICPC') {
      let wrong = 0;
      for (const s of pSubs) {
        if (s.status === 'Accepted') {
          problems_solved += 1;
          total_score += 1;
          const mins = Math.max(
            0,
            Math.floor((new Date(s.submitted_at) - new Date(event.start_time)) / 60000)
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
          s.total_test_cases > 0 ? s.passed_test_cases / s.total_test_cases : 0;
        best = Math.max(best, Math.round(ratio * maxScore));
      }
      if (solved) problems_solved += 1;
      total_score += best;
    } else {
      if (pSubs.some((s) => s.status === 'Accepted')) {
        problems_solved += 1;
        total_score += maxScore;
      }
    }
  });

  await EventRegistration.updateOne(
    { event_id: eventId, user_id: userId },
    { $set: { total_score, total_penalty, problems_solved } }
  );
}

exports.runSampleCode = async (req, res, next) => {
  try {
    const problem_id = String(req.body.problem_id || '').trim();
    const source_code = String(req.body.source_code || '');

    if (!problem_id || !source_code.trim()) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'problem_id dan source_code wajib diisi.',
      });
    }

    const problem = await Problem.findOne({
      problem_id,
      status: 'PUBLISHED',
    }).lean();

    if (!problem) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Soal tidak ditemukan atau belum dipublikasikan.',
      });
    }

    const sampleTestCases = await TestCase.find({
      problem_id,
      is_sample: true,
    }).lean();

    if (sampleTestCases.length === 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Soal ini belum memiliki sample test case.',
      });
    }

    const evaluation = await evaluateTestCases({
      source_code,
      testCases: sampleTestCases,
      time_limit_ms: problem.time_limit_ms,
    });

    return res.status(200).json({
      success: true,
      data: {
        status: evaluation.finalStatus,
        execution_time: evaluation.execution_time,
        memory_used: evaluation.memory_used,
        passed_test_cases: evaluation.passedCount,
        total_test_cases: evaluation.totalCount,
        results: evaluation.results,
      },
      message: 'Eksekusi sample test case selesai.',
    });
  } catch (err) {
    next(err);
  }
};

exports.submitSolution = async (req, res, next) => {
  try {
    const problem_id = String(req.body.problem_id || '').trim();
    const source_code = String(req.body.source_code || '');
    const event_id = req.body.event_id ? String(req.body.event_id).trim() : null;

    if (!problem_id || !source_code.trim()) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'problem_id dan source_code wajib diisi.',
      });
    }

    const problem = await Problem.findOne({
      problem_id,
      status: 'PUBLISHED',
    }).lean();

    if (!problem) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'Soal tidak ditemukan atau belum dipublikasikan.',
      });
    }

    const allTestCases = await TestCase.find({ problem_id }).lean();
    if (allTestCases.length === 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Soal ini belum memiliki test case untuk dinilai.',
      });
    }

    const submission_id = `SUB${Date.now()}${Math.floor(Math.random() * 1000)}`;
    await Submission.create({
      submission_id,
      user_id: req.user.user_id,
      problem_id,
      event_id,
      source_code,
      status: 'Pending',
      execution_time: 0,
      memory_used: 0,
      passed_test_cases: 0,
      total_test_cases: allTestCases.length,
      submitted_at: new Date(),
    });

    const evaluation = await evaluateTestCases({
      source_code,
      testCases: allTestCases,
      time_limit_ms: problem.time_limit_ms,
    });

    const updatedSubmission = await Submission.findOneAndUpdate(
      { submission_id },
      {
        $set: {
          status: evaluation.finalStatus,
          execution_time: evaluation.execution_time,
          memory_used: evaluation.memory_used,
          passed_test_cases: evaluation.passedCount,
          total_test_cases: evaluation.totalCount,
        },
      },
      { new: true }
    ).lean();

    if (evaluation.finalStatus === 'Accepted') {
      await recalculateCourseProgress(req.user.user_id, problem_id);
    }

    if (event_id) {
      await recalculateEventRegistration(req.user.user_id, event_id);
    }

    return res.status(201).json({
      success: true,
      data: updatedSubmission,
      message: `Submisi selesai dinilai: ${evaluation.finalStatus}.`,
    });
  } catch (err) {
    next(err);
  }
};
