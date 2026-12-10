'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { ApiError, fetchOrganizerEvents } from '@/lib/api';
import type { OrganizerEventsResponse, OrganizerEvent } from '@/types/event';

function AttendeeRostersContent() {
  const [data, setData] = useState<OrganizerEventsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadEvents() {
      setLoading(true);
      setError(null);

      try {
        const result = await fetchOrganizerEvents();

        if (!ignore) setData(result);
      } catch (e) {
        if (ignore) return;

        if (e instanceof ApiError && e.status === 401) {
          setError('Please log in to view attendee rosters.');
        } else if (e instanceof ApiError && e.status === 403) {
          setError('This page is for organizers only.');
        } else {
          setError(
            e instanceof Error ? e.message : 'Could not load your events.'
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadEvents();

    return () => {
      ignore = true;
    };
  }, []);

  const allEvents = useMemo(() => {
    const events: OrganizerEvent[] = [];

    if (data?.upcoming) events.push(...data.upcoming);
    if (data?.past) events.push(...data.past);

    return events;
  }, [data]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return allEvents;

    return allEvents.filter((event) =>
      event.title.toLowerCase().includes(query) ||
      event.venue.toLowerCase().includes(query) ||
      event.location.toLowerCase().includes(query)
    );
  }, [allEvents, search]);

  const totalAttendees = allEvents.reduce(
    (total, event) => total + (event.rsvp_count || 0),
    0
  );

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return (
    <div className="flex min-h-screen w-full gap-4 bg-oat p-3 font-sans text-night sm:gap-6 sm:p-4">
      <Sidebar active="rosters" />

      <main className="min-w-0 flex-1 py-4 sm:pr-2">
        {/* Page heading */}
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Attendee Rosters
          </h1>

          <p className="mt-2 text-sm text-night/70 sm:text-base">
            View and manage registrations for your events.
          </p>
        </div>

        {/* Summary cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0 rounded-[2rem] bg-lilac p-6 sm:p-7">
            <p className="text-sm text-night/70">Total Events</p>

            <p className="mt-2 font-display text-5xl font-extrabold">
              {allEvents.length}
            </p>
          </div>

          <div className="min-w-0 rounded-[2rem] bg-sun p-6 sm:p-7">
            <p className="text-sm text-night/70">Total Registrations</p>

            <p className="mt-2 font-display text-5xl font-extrabold">
              {totalAttendees}
            </p>
          </div>
        </div>

        {/* Registration lists */}
        <section className="mt-6 min-w-0 rounded-[2rem] bg-white p-4 sm:p-6">
          {/* Section heading and search */}
          <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,360px)] lg:items-center">
            <div className="min-w-0">
              <h2 className="text-xs font-bold uppercase tracking-[0.15em]">
                Event Registration Lists
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-night/60">
                Select an event to view its registered attendees.
              </p>
            </div>

            <label className="flex h-12 min-w-0 w-full items-center gap-3 rounded-full border-2 border-night bg-white px-4">
              <svg
                className="shrink-0"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>

              <input
                type="text"
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-night/50"
              />
            </label>
          </div>

          {loading && (
            <p className="animate-pulse py-10">
              Loading attendee rosters...
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {!loading && !error && (
            <div className="mt-6">
              {filteredEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-night/30 px-4 py-12 text-center">
                  <p className="font-bold">No events found.</p>

                  <p className="mt-2 text-sm text-night/60">
                    Your events will appear here once you create them.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredEvents.map((event) => (
                    <div
                      key={event.id}
                      className="grid min-w-0 grid-cols-1 items-center gap-5 rounded-2xl border border-night/15 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-6"
                    >
                      {/* Event information */}
                      <div className="min-w-0">
                        <h3 className="break-words text-base font-bold sm:text-lg">
                          {event.title}
                        </h3>

                        <p className="mt-2 text-sm text-night/60">
                          {formatDate(event.start_time)}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3">
                          <span className="rounded-full bg-oat px-3 py-2 text-xs font-bold">
                            {event.rsvp_count} / {event.capacity} registered
                          </span>

                          <span
                            className={`rounded-full border border-night px-3 py-1.5 text-xs font-bold ${
                              event.status === 'cancelled'
                                ? 'bg-sand'
                                : 'bg-mint'
                            }`}
                          >
                            {event.status === 'cancelled'
                              ? 'Cancelled'
                              : 'Active'}
                          </span>
                        </div>
                      </div>

                      {/* Attendee button */}
                      <Link
                        href={`/dashboard/events/${event.id}/registrations`}
                        className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-full bg-night px-6 py-3 text-sm font-bold text-white transition hover:opacity-90 md:w-auto"
                      >
                        View Attendees
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Next.js (cacheComponents) needs runtime data to sit inside <Suspense>
export default function AttendeeRostersPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-oat" />}>
      <AttendeeRostersContent />
    </Suspense>
  );
}