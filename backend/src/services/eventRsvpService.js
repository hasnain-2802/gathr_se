const supabase = require('../lib/supabase');
const { HttpError } = require('../utils/httpError');
const { getEventById, getConfirmedRsvpCount } = require('./eventService');

// What the frontend needs to draw "14 / 50 spots left" and the RSVP button
function summarize(eventId, confirmedCount, capacity, hasRsvped) {
  return {
    event_id: eventId,
    rsvp_count: confirmedCount,
    capacity,
    spots_left: Math.max(capacity - confirmedCount, 0),
    has_rsvped: hasRsvped,
  };
}

// Calls a Postgres function from database/rsvp_functions.sql and returns its single row
async function callRsvpFunction(name, eventId, attendeeId) {
  const { data, error } = await supabase.rpc(name, {
    p_event_id: eventId,
    p_attendee_id: attendeeId,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error(`${name} returned no result`);
  return row;
}

/**
 * GTR-33: RSVP with one click. The seat is reserved immediately.
 * GTR-35: 409 if the attendee already has a confirmed RSVP for this event.
 * GTR-38: returns the updated RSVP count.
 */
async function createRsvp(eventId, attendeeId) {
  const row = await callRsvpFunction('rsvp_to_event', eventId, attendeeId);

  switch (row.result_code) {
    case 'ok':
      return summarize(eventId, row.confirmed_count, row.event_capacity, true);
    case 'already_rsvped': // GTR-35
      throw new HttpError(409, 'You have already RSVPed to this event');
    case 'event_full':
      throw new HttpError(409, 'This event is full');
    case 'event_closed':
      throw new HttpError(409, 'This event is no longer open for RSVPs');
    case 'event_not_found':
      throw new HttpError(404, 'Event not found');
    default:
      throw new Error(`Unexpected rsvp_to_event result: ${row.result_code}`);
  }
}

/**
 * GTR-38: cancel an RSVP. The seat is freed and the new count is returned.
 */
async function cancelRsvp(eventId, attendeeId) {
  const row = await callRsvpFunction('cancel_rsvp', eventId, attendeeId);

  switch (row.result_code) {
    case 'ok':
      return summarize(eventId, row.confirmed_count, row.event_capacity, false);
    case 'not_rsvped':
      throw new HttpError(404, 'You have no RSVP for this event');
    case 'event_not_found':
      throw new HttpError(404, 'Event not found');
    default:
      throw new Error(`Unexpected cancel_rsvp result: ${row.result_code}`);
  }
}

/**
 * GTR-38: current count + whether THIS attendee is registered
 * (so the page can show "RSVP NOW" or "Registered!").
 */
async function getRsvpStatus(eventId, attendeeId) {
  const event = await getEventById(eventId);
  if (!event) throw new HttpError(404, 'Event not found');

  const count = await getConfirmedRsvpCount(eventId);

  const { data, error } = await supabase
    .from('rsvps')
    .select('id')
    .eq('event_id', eventId)
    .eq('attendee_id', attendeeId)
    .eq('status', 'confirmed')
    .maybeSingle();
  if (error) throw error;

  return summarize(eventId, count, event.capacity, Boolean(data));
}

/**
 * My RSVPs page: every confirmed RSVP for this attendee, with the event details,
 * soonest event first.
 */
async function listMyRsvps(attendeeId) {
  const { data, error } = await supabase
    .from('rsvps')
    .select(
      'id, event:events(id, title, description, start_time, end_time, venue, location, category, image_url, status, capacity)',
    )
    .eq('attendee_id', attendeeId)
    .eq('status', 'confirmed');
  if (error) throw error;

  return (data ?? [])
    .filter((r) => r.event)
    .map((r) => ({ rsvp_id: r.id, event: r.event }))
    .sort((a, b) => new Date(a.event.start_time) - new Date(b.event.start_time));
}

module.exports = { createRsvp, cancelRsvp, getRsvpStatus, listMyRsvps };