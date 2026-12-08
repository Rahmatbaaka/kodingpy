const express = require('express');
const {
  getPublishedProblems,
  getProblemBySlug,
  getMyProblems,
  createMyProblem,
  updateMyProblem,
  deleteMyProblem,
} = require('../controllers/problemController');
const { protectUser } = require('../middlewares/authMiddleware');

const publicProblemRouter = express.Router();
publicProblemRouter.get('/', getPublishedProblems);
publicProblemRouter.get('/:slug', getProblemBySlug);

const myProblemRouter = express.Router();
myProblemRouter.use(protectUser);
myProblemRouter.get('/', getMyProblems);
myProblemRouter.post('/', createMyProblem);
myProblemRouter.put('/:problemId', updateMyProblem);
myProblemRouter.delete('/:problemId', deleteMyProblem);

module.exports = { publicProblemRouter, myProblemRouter };
