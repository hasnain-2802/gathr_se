'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
import { ApiError, fetchOrganizerEvents } from '@/lib/api';
import type { OrganizerEvent } from '@/types/event';

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function AttendeeRostersIndexPage() {
  const [events, setEvents] = useState<OrganizerEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    fetchOrganizerEvents()
      .then((d) => {
        if (ignore) return;
        const all = [...(d.upcoming ?? []), ...(d.past ?? [])];
        all.sort((a, b) => +new Date(b.start_time) - +new Date(a.start_time));
        setEvents(all);
      })
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.status === 401) setError('Please log in to view this page.');
        else if (e instanceof ApiError && e.status === 403) setError('This page is for organizers only.');
        else setError(e.message ?? 'Something went wrong.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-cream flex">
      <Sidebar />
      <main className="flex-1 p-8 lg:p-10 max-w-5xl">
        <h1 className="font-serif text-4xl font-medium tracking-tight">Attendee Rosters</h1>
        <p className="mt-2 text-sm text-muted">Choose an event to see who has registered.</p>

        {loading && <p className="py-10 text-muted/70">Loading your events...</p>}
        {error && (
          <div className="mt-6 rounded-2xl bg-danger/10 border border-danger/30 p-4 text-sm text-danger">
            {error}
          </div>
        )}
        {!loading && !error && events.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-line p-8 text-center text-muted">
            You have no events yet.
          </div>
        )}

        <div className="mt-6 space-y-3">
          {events.map((e) => (
            <Link
              key={e.id}
              href={`/dashboard/events/${e.id}/registrations`}
              className="flex items-center justify-between gap-4 rounded-2xl bg-panel p-5 hover:brightness-110 transition-all"
            >
              <div>
                <p className="font-bold">{e.title}</p>
                <p className="text-sm text-muted">
                  {fmt(e.start_time)} · {e.venue}
                  {e.status === 'cancelled' ? ' · Cancelled' : ''}
                </p>
              </div>
              <span className="whitespace-nowrap text-sm font-semibold">
                {e.rsvp_count} / {e.capacity} registered →
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}