const { HttpError } = require('../utils/httpError');
const {
  createRsvp,
  cancelRsvp,
  getRsvpStatus,
  listMyRsvps,
} = require('../services/eventRsvpService');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function eventIdFrom(req) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) throw new HttpError(400, 'Invalid event ID');
  return id;
}

async function rsvp(req, res) {
  const data = await createRsvp(eventIdFrom(req), req.user.id);
  res.status(201).json({ data });
}

async function cancel(req, res) {
  const data = await cancelRsvp(eventIdFrom(req), req.user.id);
  res.json({ data });
}

async function status(req, res) {
  const data = await getRsvpStatus(eventIdFrom(req), req.user.id);
  res.json({ data });
}

async function mine(req, res) {
  const data = await listMyRsvps(req.user.id);
  res.json({ data });
}

module.exports = { rsvp, cancel, status, mine };