const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getAdminCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseModules,
  createModule,
  updateModule,
  deleteModule,
  getModuleContents,
  createContent,
  updateContent,
  deleteContent,
  getModuleProblems,
  addModuleProblem,
  updateModuleProblem,
  deleteModuleProblem,
  getPendingReviews,
  getReviewDetail,
  submitProblemReview,
  testRunReviewProblem,
  getAdminEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventProblems,
  addEventProblem,
  updateEventProblem,
  deleteEventProblem,
  finalizeEventRating,
} = require('../controllers/adminController');
const { protectAdmin } = require('../middlewares/authMiddleware');

router.use(protectAdmin);

// Dashboard
router.get('/dashboard', getAdminDashboard);

// Courses
router.get('/courses', getAdminCourses);
router.post('/courses', createCourse);
router.put('/courses/:courseId', updateCourse);
router.delete('/courses/:courseId', deleteCourse);

// Modules
router.get('/courses/:courseId/modules', getCourseModules);
router.post('/courses/:courseId/modules', createModule);
router.put('/courses/:courseId/modules/:moduleId', updateModule);
router.delete('/courses/:courseId/modules/:moduleId', deleteModule);
router.put('/modules/:moduleId', updateModule);
router.delete('/modules/:moduleId', deleteModule);

// Contents
router.get('/modules/:moduleId/contents', getModuleContents);
router.post('/modules/:moduleId/contents', createContent);
router.put('/modules/:moduleId/contents/:contentId', updateContent);
router.delete('/modules/:moduleId/contents/:contentId', deleteContent);

// Module Problems
router.get('/modules/:moduleId/problems', getModuleProblems);
router.post('/modules/:moduleId/problems', addModuleProblem);
router.put('/modules/:moduleId/problems/:problemId', updateModuleProblem);
router.delete('/modules/:moduleId/problems/:problemId', deleteModuleProblem);

// Problem Reviews
router.get('/reviews', getPendingReviews);
router.get('/reviews/:problemId', getReviewDetail);
router.post('/reviews/:problemId', submitProblemReview);
router.post('/reviews/:problemId/test-run', testRunReviewProblem);

// Events & Finalize Rating
router.get('/events', getAdminEvents);
router.post('/events', createEvent);
router.put('/events/:eventId', updateEvent);
router.delete('/events/:eventId', deleteEvent);
router.get('/events/:eventId/problems', getEventProblems);
router.post('/events/:eventId/problems', addEventProblem);
router.put('/events/:eventId/problems/:problemId', updateEventProblem);
router.delete('/events/:eventId/problems/:problemId', deleteEventProblem);
router.post('/events/:eventId/finalize-rating', finalizeEventRating);

module.exports = router;
