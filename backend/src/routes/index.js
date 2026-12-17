const router = require('express').Router();
const { verifyToken, requireOrganizer } = require('../middleware/auth');

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use(verifyToken);

router.get('/me', (req, res) => res.json({ data: req.user }));

router.use('/organizer', requireOrganizer, require('./organizer'));
router.use('/events', require('./events'));
router.use('/events', require('./eventRsvps'));
router.use('/events', require('./eventAttendees'));
router.use('/profile', require('./profile'));

module.exports = router;
