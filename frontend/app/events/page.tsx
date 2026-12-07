'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import Link from 'next/link';

type EventItem = {
  id: string;
  title: string;
  category: string;
  start_time: string;
  venue: string;
  location: string;
  capacity: number;
};

// Works whether NEXT_PUBLIC_API_URL is "http://localhost:5000" or ends in /api or /api/v1
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000')
  .replace(/\/+$/, '')
  .replace(/\/api(\/v1)?$/, '');

const RANGES = [
  { key: '', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

// The events table has no image column, so cards get a gradient picked from the category
const GRADIENTS = [
  'linear-gradient(135deg, #6b2f22 0%, #3a2216 50%, #1a1511 100%)',
  'linear-gradient(135deg, #7a5a22 0%, #3a2c16 50%, #1a1511 100%)',
  'linear-gradient(135deg, #3d5675 0%, #232c3a 50%, #1a1511 100%)',
  'linear-gradient(135deg, #3f5a26 0%, #26301a 50%, #1a1511 100%)',
  'linear-gradient(135deg, #6b5c47 0%, #3a3126 50%, #1a1511 100%)',
];

const gradientFor = (category: string) => {
  let hash = 0;
  for (const ch of category) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
};

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date} · ${time}`;
};

const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";

async function getAccessToken(): Promise<string | null> {
  const stored = localStorage.getItem('access_token') || localStorage.getItem('gathr_token');
  if (stored) return stored;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export default function ExploreEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [range, setRange] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  // Wait 300ms after the last keystroke before calling the server
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async (r: string, cat: string, loc: string, q: string) => {
    const myId = ++requestId.current;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (r) params.set('range', r);
    if (cat) params.set('category', cat);
    if (loc) params.set('location', loc);
    if (q) params.set('q', q);
    const qs = params.toString();
    const url = `${API_URL}/api/v1/events${qs ? `?${qs}` : ''}`;

    try {
      const token = await getAccessToken();
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: 'no-store',
      });

      let json: { data?: EventItem[]; message?: string } | null = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }

      if (myId !== requestId.current) return; // a newer request replaced this one

      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = '/login';
          return;
        }
        setError(
          json?.message
            ? `${json.message} (${res.status})`
            : res.status === 404
              ? `Feed endpoint not found (404) at ${url}`
              : `Server returned ${res.status}`
        );
        setEvents([]);
        return;
      }

      const data = json?.data ?? [];
      setEvents(data);
      setCategoryOptions((prev) => Array.from(new Set([...prev, ...data.map((e) => e.category)])).sort());
      setLocationOptions((prev) => Array.from(new Set([...prev, ...data.map((e) => e.location)])).sort());
    } catch {
      if (myId !== requestId.current) return;
      setError('Could not reach the backend. Is it running on port 5000?');
      setEvents([]);
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(range, category, location, debouncedSearch);
  }, [load, range, category, location, debouncedSearch]);

  const logout = async () => {
    // Without signOut(), Supabase still thinks the session is active in the background
    await supabase.auth.signOut();
    localStorage.removeItem('access_token');
    localStorage.removeItem('gathr_token');
    window.location.href = '/login';
  };

  const navItem = (label: string, active = false, href?: string): React.ReactNode => {
    const style: React.CSSProperties = {
      display: 'block',
      padding: '12px 20px',
      borderRadius: 999,
      fontSize: 15,
      textDecoration: 'none',
      color: 'white',
      background: active ? 'var(--color-brand)' : 'transparent',
      boxShadow: active ? '0 0 24px rgba(212, 84, 59, 0.45)' : 'none',
      opacity: active || href ? 1 : 0.6,
      marginBottom: 6,
    };
    return href ? (
      <Link href={href} style={style}>
        {label}
      </Link>
    ) : (
      <span style={style} title="Separate story">
        {label}
      </span>
    );
  };

  const selectStyle: React.CSSProperties = {
    padding: '6px 14px',
    borderRadius: 999,
    border: 'none',
    background: 'var(--color-panel-2)',
    color: 'white',
    fontSize: 13,
    cursor: 'pointer',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-canvas)', color: 'white' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 240,
          flexShrink: 0,
          background: 'var(--color-ink)',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28, paddingLeft: 8 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'var(--color-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
            }}
          >
            G
          </div>
          <span style={{ fontFamily: SERIF, fontSize: 28 }}>Gathr</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28, paddingLeft: 8 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--color-sky)' }} />
          <div style={{ fontSize: 13, lineHeight: 1.4 }}>
            <div>[Your Name]</div>
            <div style={{ opacity: 0.7 }}>Attendee</div>
            <div style={{ textDecoration: 'underline' }}>My Profile</div>
          </div>
        </div>

        <nav style={{ flex: 1 }}>
          {navItem('Explore Events', true, '/events')}
          {navItem('My RSVPs', false, '/my-rsvps')}
          {navItem('My Events')}
        </nav>

        <button
          type="button"
          onClick={logout}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'white',
            textAlign: 'left',
            padding: '12px 20px',
            cursor: 'pointer',
            fontSize: 15,
          }}
        >
          Log out
        </button>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, padding: '32px 40px', minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 24, alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontFamily: SERIF, fontSize: 44, fontWeight: 500, margin: 0 }}>Explore City Events</h1>
            <p style={{ opacity: 0.7, fontSize: 14, margin: '8px 0 24px' }}>
              Discover community meetups, tech workshops, and student events happening around the city.
            </p>
          </div>
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search events…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
            style={{
              width: 280,
              padding: '14px 20px',
              borderRadius: 16,
              border: '1px solid var(--color-line)',
              background: 'var(--color-panel)',
              color: 'white',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
          <span style={{ fontSize: 14 }}>Date:</span>
          <div style={{ display: 'flex', background: 'var(--color-panel-2)', borderRadius: 999, padding: 4 }}>
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                style={{
                  padding: '8px 20px',
                  borderRadius: 999,
                  border: 'none',
                  cursor: 'pointer',
                  color: 'white',
                  fontSize: 14,
                  background: range === r.key ? 'var(--color-brand)' : 'transparent',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span style={{ fontSize: 14 }}>Category:</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={selectStyle}>
            <option value="">All</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {capitalize(c)}
              </option>
            ))}
          </select>

          <span style={{ fontSize: 14 }}>Location:</span>
          <select value={location} onChange={(e) => setLocation(e.target.value)} style={selectStyle}>
            <option value="">All</option>
            {locationOptions.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {!loading && !error && (
          <p style={{ opacity: 0.6, fontSize: 13, margin: '0 0 20px' }}>
            Showing {events.length} active events
            {debouncedSearch ? ` matching "${debouncedSearch}"` : ' matching your filters'}
          </p>
        )}
        {loading && <p style={{ opacity: 0.8 }}>Loading events…</p>}
        {error && <p style={{ color: 'var(--color-danger)' }}>{error}</p>}
        {!loading && !error && events.length === 0 && (
          <p style={{ opacity: 0.8 }}>
            {debouncedSearch ? `No events match "${debouncedSearch}".` : 'No upcoming events found.'}
          </p>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 24,
          }}
        >
          {events.map((ev) => (
            <article
              key={ev.id}
              style={{
                position: 'relative',
                minHeight: 230,
                borderRadius: 24,
                padding: 20,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                overflow: 'hidden',
                background: gradientFor(ev.category),
              }}
            >
              {/* dark fade so text stays readable */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(26,21,17,0.85) 10%, rgba(26,21,17,0) 70%)',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: 16,
                  left: 16,
                  fontSize: 12,
                  background: 'var(--color-cream)',
                  color: 'var(--color-panel)',
                  padding: '4px 12px',
                  borderRadius: 999,
                  fontWeight: 500,
                }}
              >
                {capitalize(ev.category)}
              </span>
              <div style={{ position: 'relative' }}>
                <h2 style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 600, margin: '0 0 6px' }}>{ev.title}</h2>
                <p style={{ fontSize: 13, opacity: 0.85, margin: '2px 0' }}>{ev.capacity} seats</p>
                <p style={{ fontSize: 13, opacity: 0.85, margin: '2px 0' }}>{formatDate(ev.start_time)}</p>
                <p style={{ fontSize: 13, opacity: 0.85, margin: '2px 0 14px' }}>
                  {ev.venue}, {ev.location}
                </p>
                <Link
                  href={`/events/${ev.id}`}
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    width: '100%',
                    padding: '12px 0',
                    borderRadius: 999,
                    background: 'rgba(42, 34, 23, 0.9)',
                    color: 'white',
                    fontSize: 14,
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  View Details &amp; RSVP
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
