const supabase = require('../lib/supabase');
const { validateEvent } = require('../validators/eventValidator');
const { HttpError } = require('../utils/httpError');
const {
  updateEvent,
  getEventById,
  getConfirmedRsvpCount,
  hasConfirmedRsvp,
  cancelEvent,
} = require('../services/eventService');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getEvent(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const event = await getEventById(id);
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  if (event.status === 'cancelled' && event.organizer_id !== req.user.id) {
    const hadRsvp = await hasConfirmedRsvp(id, req.user.id);
    if (!hadRsvp) throw new HttpError(404, 'Event not found');
  }

  const rsvpCount = await getConfirmedRsvpCount(id);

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

async function editEvent(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const updated = await updateEvent(id, req.user.id, req.body);
  res.json({ data: updated });
}

async function createEvent(req, res) {
  const errors = validateEvent(req.body);
  if (errors.length) {
    return res.status(400).json({ code: 400, message: errors.join('; ') });
  }

  const b = req.body;
  const { data, error } = await supabase
    .from('events')
    .insert({
      organizer_id: req.user.id,
      title: b.title.trim(),
      description: b.description.trim(),
      start_time: new Date(b.start_time).toISOString(),
      end_time: new Date(b.end_time).toISOString(),
      venue: b.venue.trim(),
      location: b.location.trim(),
      capacity: b.capacity,
      category: b.category.trim().toLowerCase(),
      status: 'active',
      image_url: typeof b.image_url === 'string' && b.image_url.trim() ? b.image_url.trim() : null,
    })
    .select()
    .single();

  if (error) {
    console.error(error);
    return res.status(500).json({ code: 500, message: 'Could not create event' });
  }
  return res.status(201).json({ data });
}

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

function isoParam(v) {
  if (typeof v !== 'string' || !v.trim()) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

async function listEvents(req, res) {
  const { category, location, range, q } = req.query;
  const from = isoParam(req.query.from);
  const to = isoParam(req.query.to);
  if ((req.query.from && !from) || (req.query.to && !to)) {
    throw new HttpError(400, 'from and to must be valid ISO-8601 dates');
  }

  let query = supabase
    .from('events')
    .select('*')
    .eq('status', 'active')
    .gte('start_time', new Date().toISOString())
    .order('start_time', { ascending: true })
    .limit(100);

  const end = rangeEnd(range);
  if (end) query = query.lte('start_time', end.toISOString());
  if (from) query = query.gte('start_time', from.toISOString());
  if (to) query = query.lt('start_time', to.toISOString());

  if (typeof category === 'string' && category.trim()) {
    query = query.eq('category', category.trim().toLowerCase());
  }

  if (typeof location === 'string' && location.trim()) {
    const safe = location.trim().replace(/[%_]/g, (c) => `\\${c}`);
    query = query.ilike('location', `%${safe}%`);
  }

  if (typeof q === 'string' && q.trim()) {
    const term = q
      .trim()
      .slice(0, 100)
      .replace(/[%_\\]/g, (c) => `\\${c}`)
      .replace(/[,()]/g, ' ');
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
async function cancelEventHandler(req, res) {
  const { id } = req.params;
  if (!UUID_RE.test(id)) {
    throw new HttpError(400, 'Invalid event ID');
  }

  const cancelled = await cancelEvent(id, req.user.id);
  res.json({ data: cancelled });
}

module.exports = { getEvent, editEvent, createEvent, listEvents,cancelEventHandler };