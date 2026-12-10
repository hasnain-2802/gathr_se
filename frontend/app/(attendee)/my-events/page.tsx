'use client';

// My Events: the attendee's registered events, split into upcoming and past.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchMyRsvps } from '@/lib/api';
import type { MyRsvp } from '@/lib/api';
import Sidebar from '@/components/shared/Sidebar';
import { CategoryIcon, capitalize, categoryBg } from '@/components/shared/CategoryStyle';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export default function MyEventsPage() {
  const [items, setItems] = useState<MyRsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  // Set after the page loads, so the server and browser never disagree on the time
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
    let ignore = false;
    fetchMyRsvps()
      .then((l) => !ignore && setItems(l))
      .catch((e) => !ignore && setError(e.message ?? 'Something went wrong.'))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  const isPast = (r: MyRsvp) => new Date(r.event.end_time).getTime() < now;
  const shown = items
    .filter((r) => (tab === 'past' ? isPast(r) : !isPast(r)))
    .sort((a, b) => {
      const d = new Date(a.event.start_time).getTime() - new Date(b.event.start_time).getTime();
      return tab === 'past' ? -d : d;
    });

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar active="my-events" />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <h1 className="font-display text-5xl font-extrabold tracking-tight">My Events</h1>
        <p className="mt-2 text-night/60">Events you&apos;re attending or have attended.</p>

        <div className="mt-6 flex gap-2">
          {(['upcoming', 'past'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full border-2 border-night px-5 py-2 text-sm font-bold ${
                tab === t ? 'bg-night text-white' : 'bg-white hover:bg-oat'
              }`}
            >
              {capitalize(t)}
            </button>
          ))}
        </div>

        {loading && <p className="mt-8">Loading...</p>}

        {error && (
          <p role="alert" className="mt-8 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && shown.length === 0 && (
          <div className="mt-8 max-w-xl rounded-[2rem] bg-white p-8">
            <p className="text-lg font-bold">No {tab} events.</p>
            <Link href="/events" className="mt-4 inline-block font-bold underline">
              Explore Events
            </Link>
          </div>
        )}

        <ul className="mt-8 grid max-w-6xl gap-6 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ rsvp_id, event }) => (
            <li key={rsvp_id} className="overflow-hidden rounded-[2rem] bg-white">
              <Link href={`/events/${event.id}`} className="block">
                <div
                  className={`relative flex h-40 items-center justify-center overflow-hidden ${categoryBg(event.category)}`}
                >
                  <span className="absolute left-4 top-4 z-10 rounded-full border-[1.5px] border-night bg-white px-3 py-1 text-xs font-bold">
                    {capitalize(event.category)}
                  </span>
                  {event.image_url ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={event.image_url}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    </>
                  ) : (
                    <div className="relative flex h-24 w-40 items-center justify-center rounded-2xl bg-night text-powder">
                      <CategoryIcon category={event.category} size={48} />
                    </div>
                  )}
                </div>
              </Link>

              <div className="p-6">
                <h2 className="font-display text-2xl font-extrabold leading-tight">{event.title}</h2>
                <p className="mt-2 text-sm">{fmt(event.start_time)}</p>
                <p className="text-sm text-night/70">
                  {event.venue}
                  {event.location ? `, ${event.location}` : ''}
                </p>
                {event.status === 'cancelled' && (
                  <p className="mt-2 text-xs text-red-600">This event has been cancelled</p>
                )}
                <Link href={`/events/${event.id}`} className="mt-4 inline-block text-sm font-bold underline">
                  View event
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}