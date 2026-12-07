const supabase = require('../lib/supabase');
const { validateEvent } = require('../validators/eventValidator');
const { HttpError } = require('../utils/httpError');
const { updateEvent, getEventById, getConfirmedRsvpCount,cancelEvent } = require('../services/eventService');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/v1/events/:id
async function getEvent(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const event = await getEventById(id);
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  // Cancelled events are only visible to the organizer who owns them
  if (event.status === 'cancelled' && event.organizer_id !== req.user.id) {
    throw new HttpError(404, 'Event not found');
  }

  const rsvpCount = await getConfirmedRsvpCount(id);

  // "Hosted by": organization name if set, otherwise the organizer's name
  const { data: organizer } = await supabase
    .from('profiles')
    .select('full_name, organization_name')
    .eq('id', event.organizer_id)
    .maybeSingle();

  res.json({
    data: {
      ...event,
      rsvp_count: rsvpCount,
      organizer_name: organizer?.organization_name || organizer?.full_name || null,
    },
  });
}

// PUT /api/v1/events/:id  (GTR-23 / GTR-24)
async function editEvent(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const updated = await updateEvent(id, req.user.id, req.body);
  res.json({ data: updated });
}

// POST /api/v1/events
async function createEvent(req, res) {
  const errors = validateEvent(req.body);
  if (errors.length) {
    return res.status(400).json({ code: 400, message: errors.join('; ') });
  }

  const b = req.body;
  const { data, error } = await supabase
    .from('events')
    .insert({
      organizer_id: req.user.id, // from the token, never from the body
      title: b.title.trim(),
      description: b.description.trim(),
      start_time: new Date(b.start_time).toISOString(),
      end_time: new Date(b.end_time).toISOString(),
      venue: b.venue.trim(),
      location: b.location.trim(),
      capacity: b.capacity,
      category: b.category.trim().toLowerCase(),
      status: 'active',
    })
    .select()
    .single();

  if (error) {
    console.error(error);
    return res.status(500).json({ code: 500, message: 'Could not create event' });
  }
  return res.status(201).json({ data });
}

// Upper date limit for the Today / Week / Month filter
function rangeEnd(range) {
  const now = new Date();
  if (range === 'today') {
    const d = new Date(now);
    d.setHours(23, 59, 59, 999);
    return d;
  }
  if (range === 'week') return new Date(now.getTime() + 7 * 24 * 3600 * 1000);
  if (range === 'month') return new Date(now.getTime() + 30 * 24 * 3600 * 1000);
  return null;
}

// GET /api/v1/events  (discovery feed)
// Only active events that start in the future, soonest first.
// Optional filters: ?category=tech  ?location=clifton  ?range=today|week|month  ?q=keyword
async function listEvents(req, res) {
  const { category, location, range, q } = req.query;

  let query = supabase
    .from('events')
    .select('*')
    .eq('status', 'active')
    .gte('start_time', new Date().toISOString())
    .order('start_time', { ascending: true })
    .limit(100);

  const end = rangeEnd(range);
  if (end) query = query.lte('start_time', end.toISOString());

  if (typeof category === 'string' && category.trim()) {
    query = query.eq('category', category.trim().toLowerCase());
  }

  if (typeof location === 'string' && location.trim()) {
    // escape % and _ so they are matched literally
    const safe = location.trim().replace(/[%_]/g, (c) => `\\${c}`);
    query = query.ilike('location', `%${safe}%`);
  }

  // Keyword search across title, description, venue and location
  if (typeof q === 'string' && q.trim()) {
    const term = q
      .trim()
      .slice(0, 100)
      .replace(/[%_\\]/g, (c) => `\\${c}`) // match % and _ literally
      .replace(/[,()]/g, ' ');             // these would break the .or() filter syntax
    query = query.or(
      `title.ilike.%${term}%,description.ilike.%${term}%,venue.ilike.%${term}%,location.ilike.%${term}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    console.error(error);
    return res.status(500).json({ code: 500, message: 'Could not load events' });
  }
  return res.status(200).json({ data });
}
// PATCH /api/v1/events/:id/cancel  (GTR-48 / GTR-25)
async function cancelEventHandler(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const cancelled = await cancelEvent(id, req.user.id);
  res.json({ data: cancelled });
}

module.exports = { getEvent, editEvent, createEvent, listEvents,cancelEventHandler };