'use client';

import { useEffect, useState } from 'react';
import { ApiError, cancelRsvp, fetchRsvpStatus, rsvpToEvent } from '@/lib/api';
import type { RsvpSummary } from '@/lib/api';

export default function RsvpButton({ eventId }: { eventId: string }) {
  const [summary, setSummary] = useState<RsvpSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    fetchRsvpStatus(eventId)
      .then((s) => {
        if (!ignore) setSummary(s);
      })
      .catch((e) => {
        if (!ignore) setError(e instanceof ApiError ? e.message : 'Could not load RSVP status.');
      });
    return () => {
      ignore = true;
    };
  }, [eventId]);

  async function run(action: (id: string) => Promise<RsvpSummary>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const next = await action(eventId);
      setSummary(next);
      setNotice(next.has_rsvped ? "You're registered! Your spot is reserved." : 'Your RSVP has been cancelled.');
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        if (e.status === 409) fetchRsvpStatus(eventId).then(setSummary).catch(() => {});
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (!summary) {
    return <p className="text-sm text-night/70">{error ?? 'Loading...'}</p>;
  }

  const full = summary.spots_left === 0 && !summary.has_rsvped;

  return (
    <div>
      <p className="mb-3 text-lg">
        {summary.spots_left} / {summary.capacity} spots left
      </p>

      <button
        type="button"
        onClick={() => run(rsvpToEvent)}
        disabled={busy || summary.has_rsvped || full}
        className="w-full rounded-full bg-night px-6 py-4 font-bold uppercase tracking-wide text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {summary.has_rsvped ? 'Registered!' : full ? 'Event full' : busy ? 'Saving...' : 'RSVP NOW'}
      </button>

      {summary.has_rsvped && (
        <button
          type="button"
          onClick={() => run(cancelRsvp)}
          disabled={busy}
          className="mt-3 w-full text-center text-sm underline disabled:opacity-60"
        >
          Cancel RSVP
        </button>
      )}

      {notice && (
        <p role="status" className="mt-3 text-sm font-bold">
          {notice}
        </p>
      )}
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
