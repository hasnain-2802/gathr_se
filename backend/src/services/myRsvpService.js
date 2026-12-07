const supabase = require('../lib/supabase');

// All confirmed RSVPs of one attendee, with event details, split by time.
async function getMyRsvps(attendeeId) {
  const { data, error } = await supabase
    .from('rsvps')
    .select(
      'id, status, created_at, event:events(id, title, start_time, end_time, venue, location, category, capacity, status)'
    )
    .eq('attendee_id', attendeeId) // from the verified token, never from the request
    .eq('status', 'confirmed');
  if (error) throw error;

  const now = Date.now();
  const upcoming = [];
  const past = [];

  for (const row of data) {
    if (!row.event) continue;
    const item = { rsvp_id: row.id, rsvped_at: row.created_at, ...row.event };
    if (new Date(item.start_time).getTime() >= now) upcoming.push(item);
    else past.push(item);
  }

  upcoming.sort((a, b) => new Date(a.start_time) - new Date(b.start_time)); // soonest first
  past.sort((a, b) => new Date(b.start_time) - new Date(a.start_time));     // most recent first

  return { upcoming, past };
}

module.exports = { getMyRsvps };
