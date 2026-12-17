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

router.get('/', verifyToken, asyncHandler(listEvents));

router.post('/', verifyToken, requireOrganizer, asyncHandler(createEvent));

router.get('/:id', verifyToken, asyncHandler(getEvent));

router.put('/:id', verifyToken, requireOrganizer, asyncHandler(editEvent));

router.patch('/:id/cancel', verifyToken, requireOrganizer, asyncHandler(cancelEventHandler));

module.exports = router;
