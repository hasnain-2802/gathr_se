'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { ApiError, fetchEventAttendees } from '@/lib/api';
import type { AttendeeList } from '@/lib/api';

// GTR-44: organizer sees everyone registered for one of their events.

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit' });

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Stops spreadsheet programs from running a name like "=SUM(...)" as a formula
function csvCell(value: string) {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function AttendeeRosterContent() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<AttendeeList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let ignore = false;

    fetchEventAttendees(params.id)
      .then((d) => {
        if (!ignore) setData(d);
      })
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.status === 401) setError('Please log in to view this page.');
        else if (e instanceof ApiError && e.status === 403)
          setError('You can only view the attendees of your own events.');
        else if (e instanceof ApiError && e.status === 404) setError('Event not found.');
        else setError(e.message ?? 'Something went wrong.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [params.id]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!data) return [];
    if (!q) return data.attendees;
    return data.attendees.filter(
      (a) => a.full_name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
    );
  }, [data, search]);

  function exportCsv() {
    if (!data) return;
    const lines = [
      ['Attendee Name', 'Email', 'RSVP Date', 'Status'].map(csvCell).join(','),
      ...data.attendees.map((a) =>
        [a.full_name, a.email, longDate(a.rsvp_date), 'Confirmed'].map(csvCell).join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = data.event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    link.href = url;
    link.download = `attendees-${slug || 'event'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <Link href="/dashboard" className="text-sm font-bold underline">
          ← Back to Dashboard
        </Link>

        {loading && <p className="anim-pulse py-10">Loading attendees...</p>}

        {error && (
          <div role="alert" className="anim-shake mt-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {data && (
          <>
            <h1 className="anim-title mt-3 max-w-3xl font-display text-5xl font-extrabold leading-tight tracking-tight">
              Event Attendee Roster: {data.event.title}
            </h1>
            <p className="mt-3 text-sm font-bold">
              {longDate(data.event.start_time)} · {data.event.venue} · {data.rsvp_count} /{' '}
              {data.event.capacity} Registered
            </p>

            <section className="anim-fade-up mt-6 rounded-[2rem] bg-white p-6">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <label className="flex h-12 w-full items-center gap-3 rounded-full border-2 border-night bg-white px-5 sm:w-96">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search attendee name/email..."
                    className="w-full bg-transparent text-sm outline-none placeholder:text-night/50"
                  />
                </label>
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={data.attendees.length === 0}
                  className="rounded-full bg-night px-6 py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
                >
                  Export CSV
                </button>
              </div>

              {data.attendees.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-night/30 py-10 text-center text-sm text-night/60">
                  No one has registered for this event yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-night/15">
                        <th className="pb-3 pr-4 font-bold tracking-wider">Attendee Name</th>
                        <th className="pb-3 pr-4 font-bold tracking-wider">Email</th>
                        <th className="pb-3 pr-4 font-bold tracking-wider">RSVP Date</th>
                        <th className="pb-3 font-bold tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-night/15">
                      {visible.map((a) => (
                        <tr key={a.rsvp_id}>
                          <td className="py-4 pr-4 font-bold">{a.full_name}</td>
                          <td className="py-4 pr-4">{a.email}</td>
                          <td className="whitespace-nowrap py-4 pr-4">{shortDate(a.rsvp_date)}</td>
                          <td className="py-4">
                            <span className="inline-block rounded-full border-[1.5px] border-night bg-mint px-3 py-0.5 text-xs font-bold">
                              Confirmed
                            </span>
                          </td>
                        </tr>
                      ))}
                      {visible.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-night/60">
                            No attendees match your search.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-4 text-sm text-night/60">
                Showing {visible.length} of {data.rsvp_count} registered attendees
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

// Next.js (cacheComponents) needs runtime data to sit inside <Suspense>
export default function AttendeeRosterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-oat" />}>
      <AttendeeRosterContent />
    </Suspense>
  );
}