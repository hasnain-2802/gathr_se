'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';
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

export default function AttendeeRosterPage() {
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
    <div className="min-h-screen bg-canvas text-cream flex">
      <Sidebar />

      <main className="flex-1 p-8 lg:p-10 max-w-7xl overflow-x-hidden">
        <Link href="/dashboard" className="text-sm font-semibold underline hover:text-gold transition-colors">
          ← Back to Dashboard
        </Link>

        {loading && <p className="py-10 text-muted/70">Loading attendees...</p>}

        {error && (
          <div className="mt-6 rounded-2xl bg-danger/10 border border-danger/30 p-4 text-sm text-danger">
            {error}
          </div>
        )}

        {data && (
          <>
            <h1 className="font-serif text-4xl lg:text-5xl font-medium tracking-tight mt-3 max-w-3xl">
              Event Attendee Roster: {data.event.title}
            </h1>
            <p className="mt-3 text-sm font-semibold">
              {longDate(data.event.start_time)} · {data.event.venue} · {data.rsvp_count} /{' '}
              {data.event.capacity} Registered
            </p>

            <div className="mt-6 rounded-3xl bg-panel p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search attendee name/email..."
                  className="w-full sm:w-96 rounded-xl bg-panel-2 border border-line px-4 py-3 text-sm text-cream placeholder-muted/60 outline-none focus:border-brand transition-colors"
                />
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={data.attendees.length === 0}
                  className="rounded-full bg-brand px-6 py-3 text-sm font-bold text-cream hover:brightness-110 disabled:opacity-50 transition-all"
                >
                  Export CSV
                </button>
              </div>

              {data.attendees.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted/60 border border-dashed border-line rounded-2xl">
                  No one has registered for this event yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-xs uppercase tracking-wider text-cream border-b border-line">
                        <th className="pb-3 font-bold">Attendee Name</th>
                        <th className="pb-3 font-bold">Email</th>
                        <th className="pb-3 font-bold">RSVP Date</th>
                        <th className="pb-3 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {visible.map((a) => (
                        <tr key={a.rsvp_id}>
                          <td className="py-4 pr-4 font-bold">{a.full_name}</td>
                          <td className="py-4 pr-4">{a.email}</td>
                          <td className="py-4 pr-4 whitespace-nowrap">{shortDate(a.rsvp_date)}</td>
                          <td className="py-4">
                            <span className="inline-block rounded-full bg-leaf-dim text-leaf-soft px-3 py-1 text-xs font-bold">
                              Confirmed
                            </span>
                          </td>
                        </tr>
                      ))}
                      {visible.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-muted/60">
                            No attendees match your search.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="mt-4 text-sm text-muted/80">
                Showing {visible.length} of {data.rsvp_count} registered attendees
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
