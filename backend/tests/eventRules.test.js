jest.mock('../src/lib/supabase', () => {
  const users = {
    'org-token': { id: 'org-1', app_metadata: { role: 'organizer' } },
    'rsvped-token': { id: 'att-1', app_metadata: { role: 'attendee' } },
    'stranger-token': { id: 'att-2', app_metadata: { role: 'attendee' } },
  };
  const state = {
    event: null,
    rsvpHolders: ['att-1'],
    updates: [],
  };

  const from = (table) => {
    const filters = {};
    let update = null;
    const q = {
      select: () => q,
      eq: (col, val) => {
        filters[col] = val;
        return q;
      },
      update: (patch) => {
        update = patch;
        state.updates.push([table, patch]);
        return q;
      },
      maybeSingle: () => {
        if (table === 'events') return Promise.resolve({ data: state.event, error: null });
        if (table === 'profiles') return Promise.resolve({ data: { full_name: 'Org' }, error: null });
        if (table === 'rsvps') {
          const has = state.rsvpHolders.includes(filters.attendee_id);
          return Promise.resolve({ data: has ? { id: 'r1' } : null, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      },
      single: () => Promise.resolve({ data: { ...state.event, ...update }, error: null }),
      then: (resolve, reject) => Promise.resolve({ count: 1, error: null }).then(resolve, reject),
    };
    return q;
  };

  return {
    __state: state,
    auth: {
      getUser: async (t) =>
        users[t]
          ? { data: { user: users[t] }, error: null }
          : { data: { user: null }, error: { message: 'invalid' } },
    },
    from,
  };
});

const request = require('supertest');
const app = require('../src/app');
const supabase = require('../src/lib/supabase');

const ID = '11111111-1111-1111-1111-111111111111';

const baseEvent = (over = {}) => ({
  id: ID,
  organizer_id: 'org-1',
  title: 'Qawali Night',
  description: 'Live music',
  start_time: '2027-01-10T15:00:00Z',
  end_time: '2027-01-10T18:00:00Z',
  venue: 'Frere Hall',
  location: 'Saddar',
  capacity: 50,
  category: 'music',
  status: 'active',
  ...over,
});

beforeEach(() => {
  supabase.__state.event = baseEvent();
  supabase.__state.updates.length = 0;
});

describe('FR-2.4: cancelled event visibility (GET /events/:id)', () => {
  beforeEach(() => {
    supabase.__state.event = baseEvent({ status: 'cancelled' });
  });

  test('attendee with an RSVP still sees it, marked cancelled', async () => {
    const res = await request(app).get(`/api/v1/events/${ID}`).set('Authorization', 'Bearer rsvped-token');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
  });

  test('attendee without an RSVP gets 404', async () => {
    const res = await request(app).get(`/api/v1/events/${ID}`).set('Authorization', 'Bearer stranger-token');
    expect(res.status).toBe(404);
  });

  test('the owning organizer still sees it', async () => {
    const res = await request(app).get(`/api/v1/events/${ID}`).set('Authorization', 'Bearer org-token');
    expect(res.status).toBe(200);
  });
});

describe('NFR-2.2: edit validates category (PUT /events/:id)', () => {
  const put = (body) =>
    request(app).put(`/api/v1/events/${ID}`).set('Authorization', 'Bearer org-token').send(body);

  test('unknown category -> 400, nothing written', async () => {
    const res = await put({ category: 'karaoke' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Category must be one of/);
    expect(supabase.__state.updates).toHaveLength(0);
  });

  test('accepted category is normalised to lower case', async () => {
    const res = await put({ category: ' Sports ' });
    expect(res.status).toBe(200);
    expect(supabase.__state.updates[0]).toEqual(['events', { category: 'sports' }]);
  });
});
