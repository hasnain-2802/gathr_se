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

// POST /api/v1/events/:id/rsvp   (GTR-33, GTR-35)
// The attendee id comes from the verified token, never from the request body.
async function rsvp(req, res) {
  const data = await createRsvp(eventIdFrom(req), req.user.id);
  res.status(201).json({ data });
}

// DELETE /api/v1/events/:id/rsvp   (GTR-38)
async function cancel(req, res) {
  const data = await cancelRsvp(eventIdFrom(req), req.user.id);
  res.json({ data });
}

// GET /api/v1/events/:id/rsvp   (GTR-38)
async function status(req, res) {
  const data = await getRsvpStatus(eventIdFrom(req), req.user.id);
  res.json({ data });
}

// GET /api/v1/events/rsvps/mine   (My RSVPs page)
async function mine(req, res) {
  const data = await listMyRsvps(req.user.id);
  res.json({ data });
}

module.exports = { rsvp, cancel, status, mine };