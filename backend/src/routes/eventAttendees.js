const router = require('express').Router();
const { verifyToken, requireOrganizer } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { listAttendees } = require('../controllers/attendeeListController');

// Mounted at /api/v1/events, so this is /api/v1/events/:id/attendees

// GET — GTR-44: organizer sees everyone registered for one of THEIR events
router.get('/:id/attendees', verifyToken, requireOrganizer, asyncHandler(listAttendees));

module.exports = router;
