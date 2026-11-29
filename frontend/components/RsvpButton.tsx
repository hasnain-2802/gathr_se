'use client';

import { useEffect, useState } from 'react';
import { ApiError, cancelRsvp, fetchRsvpStatus, rsvpToEvent } from '@/lib/api';
import type { RsvpSummary } from '@/lib/api';

/**
 * RSVP box for the event details page (GTR-33, GTR-35, GTR-38).
 * Usage:  <RsvpButton eventId={event.id} />
 *
 * Shows "14 / 50 spots left", an "RSVP NOW" button that turns into
 * "Registered!", and a "Cancel RSVP" link. The numbers always come from
 * the server's reply, so they stay accurate.
 */
export default function RsvpButton({ eventId }: { eventId: string }) {
  const [summary, setSummary] = useState<RsvpSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setBusy(true); // disabled while sending = no accidental double-click
    setError(null);
    try {
      setSummary(await action(eventId));
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message); // e.g. "You have already RSVPed to this event"
        if (e.status === 409) fetchRsvpStatus(eventId).then(setSummary).catch(() => {});
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (!summary) {
    return <p className="text-sm text-[#d9c9b0]">{error ?? 'Loading...'}</p>;
  }

  const full = summary.spots_left === 0 && !summary.has_rsvped;

  return (
    <div>
      <p className="mb-3 text-sm text-[#d9c9b0]">
        {summary.spots_left} / {summary.capacity} spots left
      </p>

      <button
        type="button"
        onClick={() => run(rsvpToEvent)}
        disabled={busy || summary.has_rsvped || full}
        className="w-full rounded-full bg-[#d4553a] px-6 py-3 font-bold uppercase tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-70"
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

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
    </div>
  );
}
