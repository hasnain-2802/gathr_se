const { getMyRsvps } = require('../services/myRsvpService');

// GET /api/v1/rsvps/mine
async function listMine(req, res) {
  const data = await getMyRsvps(req.user.id);
  res.json({ data });
}

module.exports = { listMine };
