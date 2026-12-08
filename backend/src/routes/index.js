const router = require('express').Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/organizer', require('./organizer'));
router.use('/events', require('./events'));
router.use('/events', require('./eventRsvps')); // GTR-33, GTR-35, GTR-38
router.use('/events', require('./eventAttendees')); // GTR-44
router.use('/profile', require('./profile')); // My Profile page
// Teammates add their routes here, one line each:
// router.use('/auth', require('./auth'));
// router.use('/rsvps', require('./rsvps'));

module.exports = router;
