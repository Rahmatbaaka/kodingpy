const express = require('express');
const router = express.Router();
const {
  runSampleCode,
  submitSolution,
} = require('../controllers/submissionController');
const { protectUser } = require('../middlewares/authMiddleware');

router.post('/run', protectUser, runSampleCode);
router.post('/', protectUser, submitSolution);

module.exports = router;
