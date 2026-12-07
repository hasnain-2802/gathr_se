const router = require('express').Router();
const { verifyToken, requireOrganizer, requireAttendee } = require('../middleware/auth');

// PUBLIC (no token). Keep this short.
router.get('/health', (req, res) => res.json({ status: 'ok' }));

// EVERYTHING BELOW REQUIRES A VALID TOKEN
router.use(verifyToken);

// The frontend asks the server what role it has, instead of reading client-side metadata
router.get('/me', (req, res) => res.json({ data: req.user }));

router.use('/organizer', requireOrganizer, require('./organizer'));
router.use('/rsvps', requireAttendee, require('./rsvps')); // My RSVPs
router.use('/events', require('./events'));
router.use('/events', require('./eventRsvps'));      // GTR-33, GTR-35, GTR-38
router.use('/events', require('./eventAttendees'));  // GTR-44

module.exports = router;