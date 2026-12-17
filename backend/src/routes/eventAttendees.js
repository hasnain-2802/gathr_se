const router = require('express').Router();
const { verifyToken, requireOrganizer } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { listAttendees } = require('../controllers/attendeeListController');

router.get('/:id/attendees', verifyToken, requireOrganizer, asyncHandler(listAttendees));

module.exports = router;
