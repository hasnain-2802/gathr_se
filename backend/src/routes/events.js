const router = require('express').Router();
const { verifyToken, requireOrganizer } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const {
  getEvent,
  editEvent,
  createEvent,
  listEvents,
  cancelEventHandler,
} = require('../controllers/eventController');

// GET  /api/v1/events        — discovery feed (any logged-in user)
router.get('/', verifyToken, asyncHandler(listEvents));

// POST /api/v1/events        — create event (organizer only)
router.post('/', verifyToken, requireOrganizer, asyncHandler(createEvent));

// GET  /api/v1/events/:id    — fetch a single event (for edit form pre-fill)
router.get('/:id', verifyToken, requireOrganizer, asyncHandler(getEvent));

// PUT  /api/v1/events/:id    — GTR-23: edit event, GTR-24: RSVPs stay intact
router.put('/:id', verifyToken, requireOrganizer, asyncHandler(editEvent));

// PATCH /api/v1/events/:id/cancel — GTR-48: soft-cancel event (organizer only)
router.patch('/:id/cancel', verifyToken, requireOrganizer, asyncHandler(cancelEventHandler));

module.exports = router;
