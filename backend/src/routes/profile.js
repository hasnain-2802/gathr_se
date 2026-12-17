const router = require('express').Router();
const { verifyToken } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const { getMyProfile, patchMyProfile, patchMyRole } = require('../controllers/profileController');

router.get('/', verifyToken, asyncHandler(getMyProfile));

router.patch('/', verifyToken, asyncHandler(patchMyProfile));

router.patch('/role', verifyToken, asyncHandler(patchMyRole));

module.exports = router;
