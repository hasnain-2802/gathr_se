'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { ApiError, cancelEvent, fetchOrganizerEvents } from '@/lib/api';
import type { OrganizerEventsResponse, OrganizerEvent } from '@/types/event';

export default function DashboardPage() {
  const [data, setData] = useState<OrganizerEventsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [confirmEventId, setConfirmEventId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const LIVE_REFRESH_MS = 10_000;
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let ignore = false;
    const status = statusFilter === 'all' ? undefined : statusFilter;

    function load(showSpinner: boolean) {
      if (showSpinner) {
        setLoading(true);
        setError(null);
      }
      fetchOrganizerEvents(status)
        .then((d) => {
          if (ignore) return;
          setData(d);
          setError(null);
          setLastUpdated(new Date());
        })
        .catch((e) => {
          if (ignore) return;
          if (e instanceof ApiError && e.status === 401)
            setError('Please log in to view your dashboard.');
          else if (e instanceof ApiError && e.status === 403)
            setError('This page is for organizers only.');
          else if (showSpinner) setError(e.message ?? 'Something went wrong.');
        })
        .finally(() => {
          if (!ignore && showSpinner) setLoading(false);
        });
    }

    load(true);

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') load(false);
    };
    const timer = setInterval(refreshIfVisible, LIVE_REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);

    return () => {
      ignore = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [statusFilter]);

  const markCancelledInState = (eventId: string) => {
  setData((prev) => {
    if (!prev) return prev;
    const updateList = (list?: OrganizerEvent[]): OrganizerEvent[] =>
      list?.map((item) =>
        item.id === eventId ? { ...item, status: 'cancelled' } : item
      ) ?? [];
    return {
      ...prev,
      upcoming: updateList(prev.upcoming),
      past: updateList(prev.past),
    };
  });
};

  const handleCancelEvent = async (eventId: string) => {
    setCancellingId(eventId);
    setActionError(null);

    try {
      await cancelEvent(eventId);
      markCancelledInState(eventId);
      setConfirmEventId(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        markCancelledInState(eventId);
        setConfirmEventId(null);
        setActionError('This event is already cancelled.');
      } else if (err instanceof Error) {
        setActionError(err.message);
      } else {
        setActionError('Could not cancel event.');
      }
    } finally {
      setCancellingId(null);
    }
  };

  const allEvents = useMemo(() => {
    const list: OrganizerEvent[] = [];
    if (data?.upcoming) list.push(...data.upcoming);
    if (data?.past) list.push(...data.past);
    return list;
  }, [data]);

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) =>
      ev.title.toLowerCase().includes(search.toLowerCase()) ||
      ev.venue.toLowerCase().includes(search.toLowerCase()) ||
      ev.location.toLowerCase().includes(search.toLowerCase())
    );
  }, [allEvents, search]);

  const sections = useMemo(() => {
    const ids = new Set(filteredEvents.map((e) => e.id));
    return [
      { key: 'upcoming', label: 'Upcoming', events: (data?.upcoming ?? []).filter((e) => ids.has(e.id)) },
      { key: 'past', label: 'Past', events: (data?.past ?? []).filter((e) => ids.has(e.id)) },
    ].filter((sec) => sec.events.length > 0);
  }, [data, filteredEvents]);

  const stats = useMemo(() => {
    const total = allEvents.length;
    const totalRsvps = allEvents.reduce((acc, e) => acc + (e.rsvp_count || 0), 0);
    const active = allEvents.filter((e) => e.status === 'active').length;
    const draftsOrPast = allEvents.filter((e) => e.status === 'cancelled' || new Date(e.start_time) < new Date()).length;
    return { total, totalRsvps, active, draftsOrPast };
  }, [allEvents]);

  const upcomingList = useMemo(() => {
    return (data?.upcoming ?? []).slice(0, 6);
  }, [data]);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDayAndMonth = (iso: string) => {
    const d = new Date(iso);
    return {
      day: d.getDate().toString().padStart(2, '0'),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  };

  const statCards = [
    { label: 'Total Events', value: stats.total, bg: 'bg-lilac' },
    { label: 'Total RSVPs', value: stats.totalRsvps, bg: 'bg-sun' },
    { label: 'Active', value: stats.active, bg: 'bg-blush' },
    { label: 'Past / Cancelled', value: stats.draftsOrPast, bg: 'bg-coral' },
  ];
  const badgeColors = ['bg-powder', 'bg-blush', 'bg-mint'];

  return (
    <div className="relative isolate flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar />

      <main className="relative z-0 min-w-0 flex-1 py-4 pr-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="anim-title font-display text-5xl font-extrabold tracking-tight">Organizer Dashboard</h1>
            <p className="mt-2 text-night/70">
              Manage your created events, track RSVPs, and view analytics.
            </p>
          </div>
          <label className="flex h-14 w-full max-w-xs items-center gap-3 rounded-full border-2 border-night bg-white px-5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent outline-none placeholder:text-night/50"
            />
          </label>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {statCards.map((s, i) => (
            <div key={s.label} style={{ '--i': i } as React.CSSProperties} className={`anim-pop stagger card-hover rounded-[2rem] p-6 ${s.bg}`}>
              <p className="text-sm text-night/70">{s.label}</p>
              <p className="mt-1 font-display text-6xl font-extrabold leading-none">{s.value}</p>
            </div>
          ))}
        </div>

        {loading && <p className="anim-pulse mt-8">Loading your events and live RSVP counts...</p>}

        {error && (
          <div role="alert" className="anim-shake mt-8 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
            <div className="min-w-0 space-y-6">
              <section className="anim-fade-up rounded-[2rem] bg-white p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xs font-bold uppercase tracking-[0.15em]">My Created Events</h2>
                    <div className="flex rounded-full bg-oat p-0.5 text-xs">
                      {(['all', 'upcoming', 'past'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setStatusFilter(s)}
                          className={`rounded-full px-3 py-1 font-bold capitalize transition ${
                            statusFilter === s ? 'bg-night text-white' : 'text-night'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    {lastUpdated && (
                      <span className="text-[11px] text-night/50" title="RSVP counts refresh automatically">
                        Live · updated {lastUpdated.toLocaleTimeString('en-GB')}
                      </span>
                    )}
                  </div>

                  <Link
                    href="/dashboard/events/new"
                    className="rounded-full bg-night px-5 py-3 text-sm font-bold text-white hover:opacity-90"
                  >
                    + Create Event
                  </Link>
                </div>

                {actionError && (
                  <div className="mb-4 flex items-center justify-between rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                    <span>{actionError}</span>
                    <button type="button" onClick={() => setActionError(null)} className="ml-4 font-bold underline">
                      Dismiss
                    </button>
                  </div>
                )}

                {filteredEvents.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-night/30 py-10 text-center text-sm text-night/60">
                    No events found. Click &quot;+ Create Event&quot; to publish your first one!
                  </div>
                ) : (
                  <div className="overflow-x-auto pb-2 pr-2">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-night/15">
                          <th className="pb-3 pr-4 font-bold tracking-wider">Title</th>
                          <th className="pb-3 pr-4 font-bold tracking-wider">Date</th>
                          <th className="pb-3 pr-4 font-bold tracking-wider">Capacity</th>
                          <th className="pb-3 pr-4 font-bold tracking-wider">Status</th>
                          <th className="min-w-[250px] pb-3 pl-4 pr-2 text-right font-bold tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      {sections.map((sec) => (
                      <tbody key={sec.key} className="divide-y divide-night/15">
                        <tr>
                          <th
                            colSpan={5}
                            scope="colgroup"
                            className="pb-2 pt-5 text-xs font-bold uppercase tracking-[0.15em] text-night/60"
                          >
                            {sec.label} ({sec.events.length})
                          </th>
                        </tr>
                        {sec.events.map((e) => {
                          const isCancelled = e.status === 'cancelled';
                          return (
                            <tr key={e.id}>
                              <td className="max-w-[220px] truncate py-4 pr-4 font-bold">{e.title}</td>
                              <td className="whitespace-nowrap py-4 pr-4">{formatDate(e.start_time)}</td>
                              <td className="whitespace-nowrap py-4 pr-4">
                                {e.rsvp_count} / {e.capacity}
                              </td>
                              <td className="whitespace-nowrap py-4 pr-4">
                                {isCancelled ? (
                                  <span className="inline-block rounded-full border-[1.5px] border-dashed border-night bg-sand px-3 py-0.5 text-xs font-bold">
                                    Cancelled
                                  </span>
                                ) : (
                                  <span className="inline-block rounded-full border-[1.5px] border-night bg-mint px-3 py-0.5 text-xs font-bold">
                                    Active
                                  </span>
                                )}
                              </td>
                              <td className="min-w-[250px] whitespace-nowrap py-4 pl-4 pr-2 text-right">
                                <Link
                                  href={`/dashboard/events/${e.id}/registrations`}
                                  className="mr-4 text-xs font-bold underline"
                                >
                                  Attendees
                                </Link>
                                {!isCancelled ? (
                                  confirmEventId === e.id ? (
                                    <div className="inline-flex items-center gap-2 text-xs">
                                      <span>Cancel?</span>
                                      <button
                                        type="button"
                                        disabled={cancellingId === e.id}
                                        onClick={() => handleCancelEvent(e.id)}
                                        className="rounded-full bg-night px-3 py-1 font-bold text-white disabled:opacity-50"
                                      >
                                        {cancellingId === e.id ? 'Cancelling...' : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={cancellingId === e.id}
                                        onClick={() => setConfirmEventId(null)}
                                        className="font-bold underline disabled:opacity-50"
                                      >
                                        Keep
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-4">
                                      <Link href={`/dashboard/events/${e.id}/edit`} className="text-xs font-bold underline">
                                        Edit
                                      </Link>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActionError(null);
                                          setConfirmEventId(e.id);
                                        }}
                                        className="text-xs font-bold text-red-700 underline"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  )
                                ) : (
                                  <span className="cursor-not-allowed text-xs text-night/40">Cancelled</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      ))}
                    </table>
                  </div>
                )}
              </section>

              <section className="anim-fade-up rounded-[2rem] bg-white p-6">
                <h2 className="mb-5 text-xs font-bold uppercase tracking-[0.15em]">RSVPs per Event</h2>

                {allEvents.length === 0 ? (
                  <p className="py-4 text-sm text-night/60">No events to display analytics.</p>
                ) : (
                  <div className="space-y-3">
                    {allEvents.slice(0, 6).map((e) => {
                      const pct = Math.min(100, Math.round(((e.rsvp_count || 0) / e.capacity) * 100));
                      return (
                        <div key={e.id} className="grid grid-cols-[minmax(0,160px)_1fr_auto] items-center gap-4 text-sm">
                          <span className="truncate">{e.title}</span>
                          <div className="h-3 overflow-hidden rounded-full bg-sand">
                            <div className="bar-grow h-full rounded-full bg-night" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="whitespace-nowrap">
                            {e.rsvp_count} / {e.capacity}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <section className="anim-fade-up h-fit rounded-[2rem] bg-white p-6">
              <h2 className="mb-5 text-xs font-bold uppercase tracking-[0.15em]">Upcoming</h2>

              {upcomingList.length === 0 ? (
                <p className="py-6 text-center text-sm text-night/60">No upcoming events scheduled.</p>
              ) : (
                <div className="space-y-5">
                  {upcomingList.map((e, i) => {
                    const { day, month } = getDayAndMonth(e.start_time);
                    return (
                      <div key={e.id} style={{ '--i': i } as React.CSSProperties} className="anim-slide stagger flex items-center gap-4">
                        <div
                          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-[1.5px] border-night text-lg font-bold ${badgeColors[i % badgeColors.length]}`}
                        >
                          {day}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{e.title}</p>
                          <p className="truncate text-sm text-night/60">{month}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
