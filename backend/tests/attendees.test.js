// GTR-44: GET /api/v1/events/:id/attendees
jest.mock('../src/lib/supabase', () => {
  const users = {
    'org-token': { id: 'org-1', app_metadata: { role: 'organizer' } },
    'other-org-token': { id: 'org-2', app_metadata: { role: 'organizer' } },
    'att-token': { id: 'att-1', app_metadata: { role: 'attendee' } },
  };
  const EVENT = {
    id: '11111111-1111-1111-1111-111111111111',
    organizer_id: 'org-1',
    title: 'Intro to React',
    start_time: '2026-12-15T12:00:00Z',
    end_time: '2026-12-15T14:00:00Z',
    venue: 'Auditorium A',
    location: 'Clifton',
    capacity: 50,
    status: 'active',
  };
  const RSVPS = [
    { id: 'r1', status: 'confirmed', created_at: '2026-11-02T10:00:00Z', attendee_id: 'a1', attendee: { full_name: 'Sarah Ahmed', email: 'sarah@example.com' } },
    { id: 'r2', status: 'confirmed', created_at: '2026-11-03T10:00:00Z', attendee_id: 'a2', attendee: { full_name: 'Ali Hassan', email: 'ali.h@example.com' } },
  ];
  const calls = [];
  return {
    __calls: calls,
    auth: {
      getUser: async (t) =>
        users[t]
          ? { data: { user: users[t] }, error: null }
          : { data: { user: null }, error: { message: 'invalid' } },
    },
    from: (table) => {
      const q = {
        select: () => q,
        eq: (col, val) => { calls.push([table, col, val]); return q; },
        order: () => Promise.resolve({ data: RSVPS, error: null }),
        maybeSingle: () =>
          Promise.resolve({ data: table === 'events' ? EVENT : null, error: null }),
      };
      return q;
    },
  };
});

const request = require('supertest');
const app = require('../src/app');
const supabase = require('../src/lib/supabase');

const ID = '11111111-1111-1111-1111-111111111111';
const get = (path, token) => {
  const r = request(app).get(path);
  return token ? r.set('Authorization', `Bearer ${token}`) : r;
};

beforeEach(() => { supabase.__calls.length = 0; });

describe('GET /api/v1/events/:id/attendees', () => {
  test('owner organizer gets the event summary and confirmed attendees', async () => {
    const res = await get(`/api/v1/events/${ID}/attendees`, 'org-token');
    expect(res.status).toBe(200);
    expect(res.body.data.event.title).toBe('Intro to React');
    expect(res.body.data.event.capacity).toBe(50);
    expect(res.body.data.rsvp_count).toBe(2);
    expect(res.body.data.attendees[0]).toEqual({
      rsvp_id: 'r1', attendee_id: 'a1', full_name: 'Sarah Ahmed',
      email: 'sarah@example.com', rsvp_date: '2026-11-02T10:00:00Z', status: 'confirmed',
    });
    // only confirmed RSVPs for this event are requested
    expect(supabase.__calls).toContainEqual(['rsvps', 'status', 'confirmed']);
    expect(supabase.__calls).toContainEqual(['rsvps', 'event_id', ID]);
  });

  test('no token -> 401, attendee -> 403', async () => {
    expect((await get(`/api/v1/events/${ID}/attendees`)).status).toBe(401);
    expect((await get(`/api/v1/events/${ID}/attendees`, 'att-token')).status).toBe(403);
  });

  test("another organizer cannot see someone else's attendee list -> 403", async () => {
    const res = await get(`/api/v1/events/${ID}/attendees`, 'other-org-token');
    expect(res.status).toBe(403);
  });

  test('malformed id -> 400', async () => {
    const res = await get('/api/v1/events/not-a-uuid/attendees', 'org-token');
    expect(res.status).toBe(400);
  });
});
