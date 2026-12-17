const supabase = require('../lib/supabase');
const { HttpError } = require('../utils/httpError');
const CATEGORIES = require('../constants/categories');

const EVENT_COLUMNS =
  'id, organizer_id, title, description, start_time, end_time, venue, location, capacity, category, status, created_at, image_url';

async function getEventById(eventId) {
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_COLUMNS)
    .eq('id', eventId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function getConfirmedRsvpCount(eventId) {
  const { count, error } = await supabase
    .from('rsvps')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .eq('status', 'confirmed');

  if (error) throw error;
  return count ?? 0;
}

async function hasConfirmedRsvp(eventId, attendeeId) {
  const { data, error } = await supabase
    .from('rsvps')
    .select('id')
    .eq('event_id', eventId)
    .eq('attendee_id', attendeeId)
    .eq('status', 'confirmed')
    .maybeSingle();

  if (error) throw error;
  return Boolean(data);
}

async function updateEvent(eventId, organizerId, updates) {
  const event = await getEventById(eventId);
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  if (event.organizer_id !== organizerId) {
    throw new HttpError(403, 'You can only edit your own events');
  }

  if (event.status === 'cancelled') {
    throw new HttpError(409, 'Cannot edit a cancelled event');
  }

  const patch = {};
  const allowed = ['title', 'description', 'start_time', 'end_time', 'venue', 'location', 'capacity', 'category', 'image_url'];

  for (const field of allowed) {
    if (updates[field] !== undefined) {
      patch[field] = updates[field];
    }
  }

  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, 'No valid fields to update');
  }

  if (patch.title !== undefined) {
    if (typeof patch.title !== 'string' || patch.title.trim().length === 0) {
      throw new HttpError(400, 'Title is required');
    }
    if (patch.title.length > 120) {
      throw new HttpError(400, 'Title must be 120 characters or fewer');
    }
    patch.title = patch.title.trim();
  }

  if (patch.description !== undefined) {
    if (typeof patch.description !== 'string' || patch.description.trim().length === 0) {
      throw new HttpError(400, 'Description is required');
    }
    patch.description = patch.description.trim();
  }

  if (patch.venue !== undefined) {
    if (typeof patch.venue !== 'string' || patch.venue.trim().length === 0) {
      throw new HttpError(400, 'Venue is required');
    }
    patch.venue = patch.venue.trim();
  }

  if (patch.location !== undefined) {
    if (typeof patch.location !== 'string' || patch.location.trim().length === 0) {
      throw new HttpError(400, 'Location is required');
    }
    patch.location = patch.location.trim();
  }

  if (patch.category !== undefined) {
    if (typeof patch.category !== 'string' || patch.category.trim().length === 0) {
      throw new HttpError(400, 'Category is required');
    }
    patch.category = patch.category.trim().toLowerCase();
    if (!CATEGORIES.includes(patch.category)) {
      throw new HttpError(400, `Category must be one of: ${CATEGORIES.join(', ')}`);
    }
  }

  if (patch.image_url !== undefined && patch.image_url !== null) {
    let ok = false;
    try {
      const u = new URL(String(patch.image_url).trim());
      ok = (u.protocol === 'https:' || u.protocol === 'http:') && String(patch.image_url).length <= 2048;
    } catch {}
    if (!ok) throw new HttpError(400, 'image_url must be a valid URL');
    patch.image_url = String(patch.image_url).trim();
  }

  if (patch.capacity !== undefined) {
    const cap = Number(patch.capacity);
    if (!Number.isInteger(cap) || cap <= 0) {
      throw new HttpError(400, 'Capacity must be a positive integer');
    }
    patch.capacity = cap;
  }

  if (patch.start_time !== undefined) {
    if (isNaN(Date.parse(patch.start_time))) {
      throw new HttpError(400, 'start_time must be a valid date');
    }
  }
  if (patch.end_time !== undefined) {
    if (isNaN(Date.parse(patch.end_time))) {
      throw new HttpError(400, 'end_time must be a valid date');
    }
  }

  const finalStart = new Date(patch.start_time ?? event.start_time);
  const finalEnd = new Date(patch.end_time ?? event.end_time);
  if (finalEnd <= finalStart) {
    throw new HttpError(400, 'end_time must be after start_time');
  }

  if (patch.capacity !== undefined) {
    const confirmedCount = await getConfirmedRsvpCount(eventId);
    if (patch.capacity < confirmedCount) {
      throw new HttpError(
        400,
        `Capacity cannot be less than the current confirmed RSVP count (${confirmedCount})`
      );
    }
  }

  const { data, error } = await supabase
    .from('events')
    .update(patch)
    .eq('id', eventId)
    .select(EVENT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

async function cancelEvent(eventId, organizerId) {
  const event = await getEventById(eventId);
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }

  if (event.organizer_id !== organizerId) {
    throw new HttpError(403, 'You can only cancel your own events');
  }

  if (event.status === 'cancelled') {
    throw new HttpError(409, 'Event is already cancelled');
  }

  const { data, error } = await supabase
    .from('events')
    .update({ status: 'cancelled' })
    .eq('id', eventId)
    .select(EVENT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

module.exports = { getEventById, getConfirmedRsvpCount, hasConfirmedRsvp, updateEvent, cancelEvent };
