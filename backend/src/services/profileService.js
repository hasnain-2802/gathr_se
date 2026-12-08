const supabase = require('../lib/supabase');
const { HttpError } = require('../utils/httpError');
const { getOrganizerEvents } = require('./organizerService');

const ROLES = ['attendee', 'organizer'];

// Attendee tiles: confirmed RSVPs for events that are still ahead vs. already happened.
// Cancelled events are not counted either way.
async function getAttendeeStats(userId) {
  const { data, error } = await supabase
    .from('rsvps')
    .select('id, event:events(start_time, status)')
    .eq('attendee_id', userId)
    .eq('status', 'confirmed');
  if (error) throw error;

  const now = Date.now();
  let upcoming = 0;
  let past = 0;
  for (const row of data) {
    const ev = Array.isArray(row.event) ? row.event[0] : row.event;
    if (!ev || ev.status === 'cancelled') continue;
    if (new Date(ev.start_time).getTime() >= now) upcoming += 1;
    else past += 1;
  }
  return { upcoming_rsvps: upcoming, past_attended: past };
}

// Organizer tiles: same numbers as the dashboard (all of my events, all confirmed RSVPs).
async function getOrganizerStats(userId) {
  const { upcoming, past } = await getOrganizerEvents(userId);
  const all = [...upcoming, ...past];
  return {
    total_events: all.length,
    total_rsvps: all.reduce((sum, e) => sum + (e.rsvp_count || 0), 0),
  };
}

// Merge new values into the user's Supabase Auth metadata (the frontend and the
// role check both read it), keeping everything that is already there.
async function mergeAuthMetadata(userId, { app, user }) {
  const { data, error } = await supabase.auth.admin.getUserById(userId);
  if (error || !data || !data.user) throw error || new HttpError(404, 'User not found');
  const u = data.user;

  const attrs = {};
  if (app) attrs.app_metadata = { ...(u.app_metadata || {}), ...app };
  if (user) attrs.user_metadata = { ...(u.user_metadata || {}), ...user };

  const { error: updateError } = await supabase.auth.admin.updateUserById(userId, attrs);
  if (updateError) throw updateError;
}

/**
 * GET /profile: account info + the stat tiles for the caller's role.
 * `authUser` is req.user from verifyToken ({ id, email, role }).
 */
async function getProfile(authUser) {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, email, role, organization_name')
    .eq('id', authUser.id)
    .maybeSingle();
  if (error) throw error;

  // Fall back to the sign-up data in Supabase Auth if the profiles row is missing a value
  const { data: authData } = await supabase.auth.admin.getUserById(authUser.id);
  const meta = (authData && authData.user && authData.user.user_metadata) || {};

  const role = authUser.role || (profile && profile.role) || null;

  let stats = {};
  if (role === 'attendee') stats = await getAttendeeStats(authUser.id);
  else if (role === 'organizer') stats = await getOrganizerStats(authUser.id);

  return {
    id: authUser.id,
    email: authUser.email || (profile && profile.email) || '',
    full_name: (profile && profile.full_name) || meta.full_name || '',
    organization_name: (profile && profile.organization_name) || meta.organization_name || null,
    role,
    stats,
  };
}

/**
 * PATCH /profile: change my name (and, for organizers, the organization name
 * that is shown as "Hosted by" on events).
 */
async function updateProfile(authUser, body) {
  const patch = {};

  if (body && body.full_name !== undefined) {
    if (typeof body.full_name !== 'string' || body.full_name.trim().length === 0) {
      throw new HttpError(400, 'Full name is required');
    }
    if (body.full_name.trim().length > 100) {
      throw new HttpError(400, 'Full name must be 100 characters or fewer');
    }
    patch.full_name = body.full_name.trim();
  }

  if (body && body.organization_name !== undefined) {
    if (authUser.role !== 'organizer') {
      throw new HttpError(403, 'Only organizers have an organization name');
    }
    const org = body.organization_name === null ? '' : body.organization_name;
    if (typeof org !== 'string') {
      throw new HttpError(400, 'Organization name must be text');
    }
    if (org.trim().length > 120) {
      throw new HttpError(400, 'Organization name must be 120 characters or fewer');
    }
    patch.organization_name = org.trim() || null;
  }

  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, 'No valid fields to update');
  }

  const { error } = await supabase.from('profiles').update(patch).eq('id', authUser.id);
  if (error) throw error;

  await mergeAuthMetadata(authUser.id, { user: patch });

  return patch;
}

/**
 * PATCH /profile/role: "I want to: Attend Events / Host Events".
 * The role the backend trusts lives in app_metadata, which users cannot edit
 * themselves, so the change has to happen here with the service-role client.
 */
async function updateRole(authUser, role) {
  if (typeof role !== 'string' || !ROLES.includes(role)) {
    throw new HttpError(400, `role must be one of: ${ROLES.join(', ')}`);
  }

  const { error } = await supabase.from('profiles').update({ role }).eq('id', authUser.id);
  if (error) throw error;

  // Keep both copies in step: the backend reads app_metadata, the frontend login reads user_metadata
  await mergeAuthMetadata(authUser.id, { app: { role }, user: { role } });

  return { role };
}

module.exports = { getProfile, updateProfile, updateRole };
