const router = require('express').Router();
const { verifyToken, requireAttendee } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { rsvp, cancel, status, mine } = require('../controllers/eventRsvpController');

// Mounted at /api/v1/events

// GET /api/v1/events/rsvps/mine - My RSVPs page.
// MUST come before any '/:id' route, or "rsvps" gets treated as an event id.
router.get('/rsvps/mine', verifyToken, requireAttendee, asyncHandler(mine));

// GET    - GTR-38: RSVP count, spots left, and whether I'm registered
router.get('/:id/rsvp', verifyToken, requireAttendee, asyncHandler(status));

// POST   - GTR-33: RSVP with one click.  GTR-35: 409 if already RSVPed.
router.post('/:id/rsvp', verifyToken, requireAttendee, asyncHandler(rsvp));

// DELETE - GTR-38: cancel my RSVP; the count goes back down
router.delete('/:id/rsvp', verifyToken, requireAttendee, asyncHandler(cancel));

module.exports = router;