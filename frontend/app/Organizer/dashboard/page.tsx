'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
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

  // GTR-43: how often the RSVP numbers refresh on their own
  const LIVE_REFRESH_MS = 10_000;
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let ignore = false;
    const status = statusFilter === 'all' ? undefined : statusFilter;

    // showSpinner = true for the first load / filter change.
    // false = quiet background refresh (no flicker, keeps old numbers if it fails).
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

    // Refresh every few seconds, and the moment the organizer returns to this tab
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

  // Combine and sort events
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

  // Analytics stats matching PDF Page 9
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

  return (
    <div
      className="min-h-screen text-cream flex"
      style={{
        backgroundColor: 'var(--color-canvas)',
        backgroundImage: 'none',
      }}
    >
      {/* Shared Left Sidebar matching PDF */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="flex-1 p-8 lg:p-10 max-w-7xl overflow-x-hidden">
        {/* Header with Title and Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-4xl lg:text-5xl font-medium tracking-tight">
              Organizer Dashboard
            </h1>
            <p className="text-sm text-muted/80 mt-1">
              Manage your created events, track RSVPs, and view analytics.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="Search events..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-64 bg-panel border border-line rounded-full px-4 py-2.5 text-xs text-cream placeholder-muted/50 outline-none focus:border-brand transition-colors"
              />
            </div>
          </div>
        </div>

        {/* 4 Stat Cards Row matching PDF Page 9 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {/* Total Events */}
          <div className="rounded-3xl p-6 bg-sky text-ink shadow-lg flex flex-col justify-between min-h-[120px]">
            <span className="text-xs font-semibold tracking-wide">Total Events</span>
            <span className="font-serif text-5xl font-normal leading-none mt-3">
              {stats.total}
            </span>
          </div>

          {/* Total RSVPs */}
          <div className="rounded-3xl p-6 bg-gold text-ink shadow-lg flex flex-col justify-between min-h-[120px]">
            <span className="text-xs font-semibold tracking-wide">Total RSVPs</span>
            <span className="font-serif text-5xl font-normal leading-none mt-3">
              {stats.totalRsvps}
            </span>
          </div>

          {/* Active */}
          <div className="rounded-3xl p-6 bg-leaf text-cream shadow-lg flex flex-col justify-between min-h-[120px]">
            <span className="text-xs font-semibold tracking-wide text-cream/80">Active</span>
            <span className="font-serif text-5xl font-normal leading-none mt-3">
              {stats.active}
            </span>
          </div>

          {/* Past / Cancelled */}
          <div className="rounded-3xl p-6 bg-brand text-cream shadow-lg flex flex-col justify-between min-h-[120px]">
            <span className="text-xs font-semibold tracking-wide text-cream">Past / Other</span>
            <span className="font-serif text-5xl font-normal leading-none mt-3">
              {stats.draftsOrPast}
            </span>
          </div>
        </div>

        {/* Loading and Error notifications */}
        {loading && (
          <div className="text-center py-10 text-muted/70">
            <p>Loading your events and live RSVP counts...</p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-danger/10 border border-danger/30 p-4 mb-6 text-danger text-sm">
            {error}
          </div>
        )}

        {/* Content Grid: Left 2 cols (Tables & Progress) + Right 1 col (Upcoming) */}
        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Columns */}
            <div className="lg:col-span-2 space-y-6">
              {/* MY CREATED EVENTS Card */}
              <div className="rounded-3xl bg-panel/90 border border-line p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
                      MY CREATED EVENTS
                    </h2>
                    {lastUpdated && (
                      <span className="text-[11px] text-muted/60" title="RSVP counts refresh automatically">
                        Live · updated {lastUpdated.toLocaleTimeString('en-GB')}
                      </span>
                    )}
                    {/* Status filter toggle */}
                    <div className="flex gap-1 text-[11px] bg-canvas p-0.5 rounded-full border border-line">
                      {(['all', 'upcoming', 'past'] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => setStatusFilter(s)}
                          className={`px-2.5 py-0.5 rounded-full capitalize transition-colors ${
                            statusFilter === s
                              ? 'bg-brand text-cream font-medium'
                              : 'text-muted hover:text-cream'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Link
                    href="/dashboard/events/new"
                    className="rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-cream shadow-[0_0_15px_rgba(212,84,59,0.5)] hover:brightness-110 transition-all flex items-center gap-1.5"
                  >
                    + Create Event
                  </Link>
                </div>

                {actionError && (
                  <div className="mb-4 rounded-2xl bg-pink-500/10 border border-pink-500/30 px-4 py-2.5 text-xs text-pink-300 flex items-center justify-between">
                    <span>{actionError}</span>
                    <button
                      type="button"
                      onClick={() => setActionError(null)}
                      className="underline ml-4 text-white"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {filteredEvents.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted/60 border border-dashed border-line rounded-2xl">
                    No events found. Click "+ Create Event" to publish your first one!
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-xs text-muted/70 border-b border-line/60">
                          <th className="pb-3 font-semibold">Title</th>
                          <th className="pb-3 font-semibold">Date</th>
                          <th className="pb-3 font-semibold">
                            RSVPs
                            <span
                              title="Updates automatically"
                              className="ml-2 inline-block h-2 w-2 rounded-full bg-leaf-soft align-middle animate-pulse"
                            />
                          </th>
                          <th className="pb-3 font-semibold">Status</th>
                          <th className="pb-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line/40 text-sm">
                        {filteredEvents.map((e) => {
                          const isCancelled = e.status === 'cancelled';
                          return (
                            <tr key={e.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-3 font-medium text-cream pr-4 max-w-[200px] truncate">
                                {e.title}
                              </td>
                              <td className="py-3 text-muted/80 whitespace-nowrap">
                                {formatDate(e.start_time)}
                              </td>
                              <td className="py-3 text-muted/80 whitespace-nowrap font-mono text-xs">
                                {e.rsvp_count} / {e.capacity}
                              </td>
                              <td className="py-3 whitespace-nowrap">
                                {isCancelled ? (
                                  <span className="inline-block rounded-full border border-dashed border-danger/60 px-2.5 py-0.5 text-xs text-danger font-medium">
                                    Cancelled
                                  </span>
                                ) : (
                                  <span className="inline-block rounded-full bg-leaf-dim text-leaf-soft px-3 py-0.5 text-xs font-semibold">
                                    Active
                                  </span>
                                )}
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                {/* GTR-44: full attendee list for this event */}
                                <Link
                                  href={`/dashboard/events/${e.id}/registrations`}
                                  className="mr-4 text-xs font-semibold text-cream underline hover:text-gold transition-colors"
                                >
                                  Attendees
                                </Link>
                                {!isCancelled ? (
<<<<<<< HEAD
                                  <Link
                                    href={`/dashboard/events/${e.id}/edit`}
                                    className="text-xs font-semibold text-cream underline hover:text-gold transition-colors"
                                  >
                                    Edit
                                  </Link>
                                ) : (
                                  <span className="text-xs text-muted/40 cursor-not-allowed">
                                    Edit
=======
                                  confirmEventId === e.id ? (
                                    <div className="inline-flex items-center gap-2 text-xs">
                                      <span className="text-pink-200">Cancel?</span>
                                      <button
                                        type="button"
                                        disabled={cancellingId === e.id}
                                        onClick={() => handleCancelEvent(e.id)}
                                        className="rounded-full bg-red-600 px-2.5 py-1 font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                                      >
                                        {cancellingId === e.id ? 'Cancelling...' : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={cancellingId === e.id}
                                        onClick={() => setConfirmEventId(null)}
                                        className="text-purple-300 hover:text-white disabled:opacity-50"
                                      >
                                        Keep
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-3">
                                      <Link
                                        href={`/dashboard/events/${e.id}/edit`}
                                        className="text-xs font-semibold text-white underline hover:text-[#ff9ff3] transition-colors"
                                      >
                                        Edit
                                      </Link>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActionError(null);
                                          setConfirmEventId(e.id);
                                        }}
                                        className="text-xs font-semibold text-red-300 hover:text-red-200 underline transition-colors"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  )
                                ) : (
                                  <span className="text-xs text-purple-300/40 cursor-not-allowed">
                                    Cancelled
>>>>>>> origin/dev
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* RSVPS PER EVENT Card */}
              <div className="rounded-3xl bg-panel/90 border border-line p-6 shadow-xl">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted mb-5">
                  RSVPS PER EVENT
                </h2>

                {allEvents.length === 0 ? (
                  <p className="text-xs text-muted/60 py-4">No events to display analytics.</p>
                ) : (
                  <div className="space-y-4">
                    {allEvents.slice(0, 6).map((e) => {
                      const pct = Math.min(100, Math.round(((e.rsvp_count || 0) / e.capacity) * 100));
                      return (
                        <div key={e.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-cream truncate max-w-[220px]">
                              {e.title}
                            </span>
                            <span className="font-mono text-muted">
                              {e.rsvp_count} / {e.capacity}
                            </span>
                          </div>
                          {/* Progress bar with Cyan fill matching PDF Page 9 */}
                          <div className="w-full h-3 rounded-full bg-track overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gold transition-all duration-500 shadow-[0_0_10px_rgba(239,179,91,0.5)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: UPCOMING list matching PDF Page 9 */}
            <div>
              <div className="rounded-3xl bg-panel/90 border border-line p-6 shadow-xl">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted mb-5">
                  UPCOMING
                </h2>

                {upcomingList.length === 0 ? (
                  <p className="text-xs text-muted/60 py-6 text-center">
                    No upcoming events scheduled.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {upcomingList.map((e) => {
                      const { day, month } = getDayAndMonth(e.start_time);
                      return (
                        <div
                          key={e.id}
                          className="flex items-center gap-3 p-2.5 rounded-2xl bg-panel-2/60 hover:bg-panel-2 transition-colors border border-transparent hover:border-line"
                        >
                          {/* Date badge circle matching PDF Page 9 */}
                          <div className="w-12 h-12 shrink-0 rounded-full bg-sky text-ink flex flex-col items-center justify-center font-bold text-xs shadow-[0_0_10px_rgba(156,188,226,0.3)]">
                            <span className="text-base leading-none font-bold">{day}</span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-cream truncate">{e.title}</p>
                            <p className="text-xs text-muted">
                              {month} · {e.venue}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}