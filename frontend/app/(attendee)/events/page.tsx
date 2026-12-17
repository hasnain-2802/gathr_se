'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { CategoryIcon, capitalize, categoryBg } from '@/components/shared/CategoryStyle';
import { API, getToken } from '@/lib/api';

type EventItem = {
  id: string;
  title: string;
  category: string;
  start_time: string;
  venue: string;
  location: string;
  capacity: number;
  organizer_name?: string | null;
  image_url?: string | null;
};

function dayBounds(day: string) {
  const start = new Date(`${day}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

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

async function fetchFeed(qs: string): Promise<{ data: EventItem[] } | { error: string }> {
  const url = `${API}/events${qs ? `?${qs}` : ''}`;
  try {
    const token = getToken();
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const json: { data?: EventItem[]; message?: string } | null = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        error: json?.message
          ? `${json.message} (${res.status})`
          : res.status === 404
            ? `Feed endpoint not found (404) at ${url}`
            : `Server returned ${res.status}`,
      };
    }
    return { data: json?.data ?? [] };
  } catch {
    return { error: 'Could not reach the backend. Is it running on port 5000?' };
  }
}

export default function ExploreEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [range, setRange] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [day, setDay] = useState('');
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [locationOptions, setLocationOptions] = useState<string[]>([]);
  const [loadedQs, setLoadedQs] = useState<string | null>(null);
  const [error, setError] = useState('');

  const qs = useMemo(() => {
    const params = new URLSearchParams();
    if (range) params.set('range', range);
    if (category) params.set('category', category);
    if (location) params.set('location', location);
    if (query) params.set('q', query);
    if (day) {
      const { from, to } = dayBounds(day);
      params.set('from', from);
      params.set('to', to);
    }
    return params.toString();
  }, [range, category, location, query, day]);

  const loading = loadedQs !== qs;

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    fetchFeed(qs).then((result) => {
      if (ignore) return;
      if ('error' in result) {
        setError(result.error);
        setEvents([]);
      } else {
        const data = result.data;
        setError('');
        setEvents(data);
        setCategoryOptions((prev) => Array.from(new Set([...prev, ...data.map((e) => e.category)])).sort());
        setLocationOptions((prev) => Array.from(new Set([...prev, ...data.map((e) => e.location)])).sort());
      }
      setLoadedQs(qs);
    });
    return () => {
      ignore = true;
    };
  }, [qs]);

  const visible = events;

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar active="explore" />

      <main className="min-w-0 flex-1 py-4 pr-4">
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

        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="text-sm font-bold">Date:</span>
          <div className="flex rounded-full bg-white p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  setRange(r.key);
                  setDay('');
                }}
                className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                  range === r.key && !day ? 'bg-night text-white' : 'text-night'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2">
            <span className="sr-only">On a specific date</span>
            <input
              type="date"
              value={day}
              onChange={(e) => {
                setDay(e.target.value);
                setRange('');
              }}
              aria-label="Events on a specific date"
              className="h-11 rounded-full border-2 border-night bg-sand px-4 text-sm font-bold outline-none"
            />
            {day && (
              <button type="button" onClick={() => setDay('')} className="text-xs font-bold underline">
                Clear
              </button>
            )}
          </label>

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