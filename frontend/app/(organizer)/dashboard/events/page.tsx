'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { ApiError, fetchOrganizerEvents } from '@/lib/api';
import type { OrganizerEventsResponse, OrganizerEvent } from '@/types/event';

type StatusFilter = 'all' | 'upcoming' | 'past';

export default function MyEventsPage() {
  const [data, setData] = useState<OrganizerEventsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    let ignore = false;

    async function loadEvents() {
      setLoading(true);
      setError(null);

      try {
        const status = statusFilter === 'all' ? undefined : statusFilter;
        const result = await fetchOrganizerEvents(status);

        if (!ignore) {
          setData(result);
        }
      } catch (e) {
        if (ignore) return;

        if (e instanceof ApiError && e.status === 401) {
          setError('Please log in to view your events.');
        } else if (e instanceof ApiError && e.status === 403) {
          setError('This page is for organizers only.');
        } else {
          setError(
            e instanceof Error ? e.message : 'Could not load events.'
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
  }, [statusFilter]);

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

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return (
    <div className="relative isolate flex min-h-screen w-full gap-4 bg-oat p-3 font-sans text-night sm:gap-6 sm:p-4">

      <Sidebar active="my-events" />

      <main className="relative z-0 min-w-0 flex-1 overflow-x-clip py-4 pr-1 sm:pr-3">

        {/* PAGE HEADER */}
        <header className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              My Events
            </h1>

            <p className="mt-2 text-sm text-night/70 sm:text-base">
              Manage all the events you've created.
            </p>
          </div>

          <Link
            href="/dashboard/events/new"
            className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-night text-sm font-bold text-white transition hover:opacity-90"
            style={{ padding: '16px 32px', minWidth: 180, marginRight: 4 }}
          >
            + Create Event
          </Link>
        </header>

        {/* SEARCH AND FILTERS */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center" style={{ marginTop: 32 }}>

          {/* SEARCH BAR */}
          <label className="flex h-14 min-w-0 w-full items-center gap-3 rounded-full border-2 border-night bg-white px-5">
            <svg
              className="shrink-0"
              width="19"
              height="19"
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
              placeholder="Search your events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-night/50"
            />
          </label>

          {/* FILTER BUBBLE */}
          <div className="flex w-full justify-start xl:w-auto xl:justify-end">
            <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white p-2">
              {(['all', 'upcoming', 'past'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`min-w-[85px] rounded-full px-5 py-3 text-sm font-bold capitalize transition ${
                    statusFilter === status
                      ? 'bg-night text-white shadow-sm'
                      : 'text-night hover:bg-oat'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* LOADING */}
        {loading && (
          <p className="mt-8 animate-pulse">
            Loading your events...
          </p>
        )}

        {/* ERROR */}
        {error && (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* EVENTS SECTION */}
        {!loading && !error && (
<section className="min-w-0 rounded-[2rem] bg-white" style={{ marginTop: 48, padding: 28 }}>
            {/* SECTION HEADING AND COUNT BUBBLE */}
            <div className="flex flex-wrap items-center justify-between gap-5" style={{ marginBottom: 32 }}>

              <h2 className="text-xs font-bold uppercase tracking-[0.15em]">
                Your Created Events
              </h2>

              <span className="inline-flex min-w-[110px] items-center justify-center rounded-full bg-oat px-6 py-3 text-sm font-bold">
                {filteredEvents.length}{' '}
                {filteredEvents.length === 1 ? 'Event' : 'Events'}
              </span>

            </div>

            {/* EMPTY STATE */}
            {filteredEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-night/30 px-4 py-14 text-center">
                <p className="font-bold">No events found.</p>

                <p className="mt-2 text-sm text-night/60">
                  Try another search or create your first event.
                </p>

                <Link
                  href="/dashboard/events/new"
                  className="mt-5 inline-block rounded-full bg-night px-6 py-3 text-sm font-bold text-white hover:opacity-90"
                >
                  Create Event
                </Link>
              </div>
            ) : (

              /* EVENTS TABLE */
              <div className="w-full overflow-x-auto pb-2">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">

                  <colgroup>
                    <col style={{ width: '30%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '13%' }} />
                    <col style={{ width: '25%' }} />
                  </colgroup>

                  <thead>
                    <tr className="border-b border-night/15">
                      <th className="px-3 pb-5 text-left">
                        Event
                      </th>

                      <th className="px-3 pb-5 text-left">
                        Date
                      </th>

                      <th className="px-3 pb-5 text-left">
                        Registrations
                      </th>

                      <th className="px-3 pb-5 text-left">
                        Status
                      </th>

                      <th className="py-0 pb-5 pl-3 pr-4 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-night/15">
                    {filteredEvents.map((event) => {
                      const cancelled = event.status === 'cancelled';

                      return (
                        <tr key={event.id}>

                          {/* EVENT NAME */}
                          <td className="px-3 py-6 font-bold">
                            <span className="block truncate">
                              {event.title}
                            </span>
                          </td>

                          {/* DATE */}
                          <td className="whitespace-nowrap px-3 py-6">
                            {formatDate(event.start_time)}
                          </td>

                          {/* REGISTRATIONS */}
                          <td className="whitespace-nowrap px-3 py-6">
                            {event.rsvp_count} / {event.capacity}
                          </td>

                          {/* STATUS */}
                          <td className="px-3 py-6">
                            <span
                              className={`inline-block whitespace-nowrap rounded-full border border-night px-4 py-2 text-xs font-bold ${
                                cancelled ? 'bg-sand' : 'bg-mint'
                              }`}
                            >
                              {cancelled ? 'Cancelled' : 'Active'}
                            </span>
                          </td>

                          {/* ACTIONS */}
                          <td className="whitespace-nowrap py-6 pl-3 pr-4">
                            <div className="flex items-center justify-end gap-5">
                              <Link
                                href={`/dashboard/events/${event.id}/edit`}
                                className="font-bold underline underline-offset-2 transition hover:opacity-60"
                              >
                                Edit
                              </Link>

                              <Link
                                href={`/dashboard/events/${event.id}/registrations`}
                                className="font-bold underline underline-offset-2 transition hover:opacity-60"
                              >
                                Attendees
                              </Link>
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}