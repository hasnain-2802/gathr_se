const router = require('express').Router();
const { verifyToken, requireAttendee } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { rsvp, cancel, status, mine } = require('../controllers/eventRsvpController');

router.get('/rsvps/mine', verifyToken, requireAttendee, asyncHandler(mine));

router.get('/:id/rsvp', verifyToken, requireAttendee, asyncHandler(status));

router.post('/:id/rsvp', verifyToken, requireAttendee, asyncHandler(rsvp));

router.delete('/:id/rsvp', verifyToken, requireAttendee, asyncHandler(cancel));

module.exports = router;