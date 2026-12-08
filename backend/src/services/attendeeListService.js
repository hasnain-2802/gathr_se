const supabase = require('../lib/supabase');
const { HttpError } = require('../utils/httpError');
const { getEventById } = require('./eventService');

/**
 * GTR-44: the full list of attendees registered for one event.
 *
 *  - 404 if the event does not exist
 *  - 403 if the caller is not the organizer who owns the event
 *  - only CONFIRMED RSVPs are listed (cancelled ones are not "coming")
 *  - oldest RSVP first
 */
async function getEventAttendees(eventId, organizerId) {
  const event = await getEventById(eventId);
  if (!event) throw new HttpError(404, 'Event not found');

  if (event.organizer_id !== organizerId) {
    throw new HttpError(403, 'You can only view attendees of your own events');
  }

  // rsvps.attendee_id points at profiles.id, so we can pull the name and email in one query
  const { data, error } = await supabase
    .from('rsvps')
    .select('id, status, created_at, attendee_id, attendee:profiles(full_name, email)')
    .eq('event_id', eventId)
    .eq('status', 'confirmed')
    .order('created_at', { ascending: true });

  if (error) throw error;

  const attendees = data.map((row) => ({
    rsvp_id: row.id,
    attendee_id: row.attendee_id,
    full_name: row.attendee ? row.attendee.full_name : 'Unknown',
    email: row.attendee ? row.attendee.email : '',
    rsvp_date: row.created_at,
    status: row.status,
  }));

  return {
    event: {
      id: event.id,
      title: event.title,
      start_time: event.start_time,
      end_time: event.end_time,
      venue: event.venue,
      location: event.location,
      capacity: event.capacity,
      status: event.status,
    },
    rsvp_count: attendees.length,
    attendees,
  };
}

module.exports = { getEventAttendees };
