const { HttpError } = require('../utils/httpError');
const { getEventAttendees } = require('../services/attendeeListService');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/v1/events/:id/attendees   (GTR-44)
// The organizer id comes from the verified token, never from the request.
async function listAttendees(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) throw new HttpError(400, 'Invalid event ID');

  const data = await getEventAttendees(id, req.user.id);
  res.json({ data });
}

module.exports = { listAttendees };
