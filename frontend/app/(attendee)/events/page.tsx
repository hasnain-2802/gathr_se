'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { CategoryIcon, capitalize, categoryBg } from '@/components/shared/CategoryStyle';

type EventItem = {
  id: string;
  title: string;
  category: string;
  start_time: string;
  venue: string;
  location: string;
  capacity: number;
  organizer_name?: string | null; // shown as "Hosted by" when the API sends it
  image_url?: string | null; // cover photo chosen by the organizer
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

const formatDate = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date} · ${time}`;
};

const selectClass =
  'h-11 cursor-pointer appearance-none rounded-full border-2 border-night bg-sand pl-5 pr-10 text-sm font-bold outline-none';

export default function ExploreEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [range, setRange] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [search, setSearch] = useState('');
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (r: string, cat: string, loc: string) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (r) params.set('range', r);
    if (cat) params.set('category', cat);
    if (loc) params.set('location', loc);
    const qs = params.toString();
    const url = `${API_URL}/api/v1/events${qs ? `?${qs}` : ''}`;

    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      let json: { data?: EventItem[]; message?: string } | null = null;
      try {
        json = await res.json();
      } catch {
        json = null;
      }

      if (!res.ok) {
        setError(
          json?.message
            ? `${json.message} (${res.status})`
            : res.status === 404
              ? `Feed endpoint not found (404) at ${url}`
              : `Server returned ${res.status}`,
        );
        setEvents([]);
        return;
      }

      const data = json?.data ?? [];
      setEvents(data);
      setCategoryOptions((prev) => Array.from(new Set([...prev, ...data.map((e) => e.category)])).sort());
      setLocationOptions((prev) => Array.from(new Set([...prev, ...data.map((e) => e.location)])).sort());
    } catch {
      setError('Could not reach the backend. Is it running on port 5000?');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(range, category, location);
  }, [load, range, category, location]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter((e) => e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q));
  }, [events, search]);

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar active="explore" />

      <main className="min-w-0 flex-1 py-4 pr-4">
        {/* Heading + search */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="anim-title font-display text-5xl font-extrabold tracking-tight">Explore City Events</h1>
            <p className="mt-2 text-night/70">
              Discover community meetups, tech workshops, and student events happening around the city.
            </p>
          </div>
          <label className="flex h-14 w-full max-w-xs items-center gap-3 rounded-full border-2 border-night bg-white px-5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              placeholder="Search events…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent outline-none placeholder:text-night/50"
            />
          </label>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="text-sm font-bold">Date:</span>
          <div className="flex rounded-full bg-white p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                  range === r.key ? 'bg-night text-white' : 'text-night'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span className="text-sm font-bold">Category:</span>
          <div className="relative">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
              <option value="">All</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {capitalize(c)}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px]">▼</span>
          </div>

          <span className="text-sm font-bold">Location:</span>
          <div className="relative">
            <select value={location} onChange={(e) => setLocation(e.target.value)} className={selectClass}>
              <option value="">All</option>
              {locationOptions.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px]">▼</span>
          </div>
        </div>

        {!loading && !error && (
          <p className="mb-5 mt-4 text-sm text-night/60">
            Showing {visible.length} active events matching your filters
          </p>
        )}
        {loading && <p className="anim-pulse mt-6">Loading events…</p>}
        {error && <p className="anim-shake mt-6 text-red-600">{error}</p>}
        {!loading && !error && visible.length === 0 && <p className="mt-6">No upcoming events found.</p>}

        {/* Cards */}
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((ev, i) => (
            <article
              key={ev.id}
              style={{ '--i': Math.min(i, 9) } as React.CSSProperties}
              className={`anim-fade-up stagger card-hover relative flex min-h-[280px] flex-col overflow-hidden rounded-[2rem] p-6 ${
                ev.image_url ? 'bg-night text-white' : categoryBg(ev.category)
              }`}
            >
              {ev.image_url && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ev.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/40 to-black/80" />
                </>
              )}

              <div className="relative flex items-start justify-between">
                <span className="rounded-full border-[1.5px] border-night bg-white px-3 py-1 text-xs font-bold text-night">
                  {capitalize(ev.category)}
                </span>
                {!ev.image_url && (
                  <span className="flex h-10 w-14 items-center justify-center rounded-xl bg-white/50">
                    <CategoryIcon category={ev.category} />
                  </span>
                )}
              </div>

              <h2 className="relative mt-4 font-display text-3xl font-extrabold leading-tight">{ev.title}</h2>
              <div className={`relative mt-2 space-y-0.5 text-sm ${ev.image_url ? 'text-white/85' : 'text-night/70'}`}>
                <p>{ev.organizer_name ? `Hosted by ${ev.organizer_name}` : `${ev.capacity} seats`}</p>
                <p>{formatDate(ev.start_time)}</p>
                <p>
                  {ev.venue}, {ev.location}
                </p>
              </div>

              <div className="relative mt-auto pt-6">
                <Link
                  href={`/events/${ev.id}`}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-night text-sm font-bold text-white hover:opacity-90"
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