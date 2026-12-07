const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const { listMine } = require('../controllers/myRsvpController');

// Mounted at /api/v1/rsvps behind verifyToken + requireAttendee (see index.js)
router.get('/mine', asyncHandler(listMine));

module.exports = router;
