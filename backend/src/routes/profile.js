const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { getMyProfile, patchMyProfile, patchMyRole } = require('../controllers/profileController');

// Mounted at /api/v1/profile. Works for both attendees and organizers;
// the user id always comes from the verified token, never from the request.

// GET   — account info + stat tiles
router.get('/', verifyToken, asyncHandler(getMyProfile));

// PATCH — change name / organization name
router.patch('/', verifyToken, asyncHandler(patchMyProfile));

// PATCH — switch between Attend Events and Host Events
router.patch('/role', verifyToken, asyncHandler(patchMyRole));

module.exports = router;
