const express = require('express');
const router = express.Router();
const {
  getCourses,
  getCourseDetail,
  enrollCourse,
  learnCourse,
} = require('../controllers/courseController');
const { protectUser } = require('../middlewares/authMiddleware');

router.get('/', getCourses);
router.get('/:courseId', getCourseDetail);
router.post('/:courseId/enroll', protectUser, enrollCourse);
router.get('/:courseId/learn', protectUser, learnCourse);

module.exports = router;
