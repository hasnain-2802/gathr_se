const { getProfile, updateProfile, updateRole } = require('../services/profileService');

// GET /api/v1/profile
async function getMyProfile(req, res) {
  const data = await getProfile(req.user);
  res.json({ data });
}

// PATCH /api/v1/profile   body: { full_name?, organization_name? }
async function patchMyProfile(req, res) {
  const data = await updateProfile(req.user, req.body);
  res.json({ data });
}

// PATCH /api/v1/profile/role   body: { role: 'attendee' | 'organizer' }
async function patchMyRole(req, res) {
  const data = await updateRole(req.user, req.body && req.body.role);
  res.json({ data });
}

module.exports = { getMyProfile, patchMyProfile, patchMyRole };
