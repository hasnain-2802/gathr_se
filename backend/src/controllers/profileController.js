const { getProfile, updateProfile, updateRole } = require('../services/profileService');

async function getMyProfile(req, res) {
  const data = await getProfile(req.user);
  res.json({ data });
}

async function patchMyProfile(req, res) {
  const data = await updateProfile(req.user, req.body);
  res.json({ data });
}

async function patchMyRole(req, res) {
  const data = await updateRole(req.user, req.body && req.body.role);
  res.json({ data });
}

module.exports = { getMyProfile, patchMyProfile, patchMyRole };
