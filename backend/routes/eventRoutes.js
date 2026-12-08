const express = require('express');
const router = express.Router();
const {
  getEvents,
  getEventBySlug,
  registerEvent,
  getEventStandings,
} = require('../controllers/eventController');
const { protectUser } = require('../middlewares/authMiddleware');

router.get('/', getEvents);
router.get('/:slug', getEventBySlug);
router.post('/:slug/register', protectUser, registerEvent);
router.get('/:slug/standings', getEventStandings);

module.exports = router;

