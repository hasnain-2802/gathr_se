'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AuthGuard from '@/components/AuthGuard';
import ConfirmDialog from '@/components/ConfirmDialog';
import { ApiError, cancelRsvp, fetchMyRsvps } from '@/lib/api';
import type { MyRsvpEvent, MyRsvps } from '@/lib/api';

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

function RsvpCard({
  item,
  canCancel,
  onCancel,
}: {
  item: MyRsvpEvent;
  canCancel: boolean;
  onCancel: (e: MyRsvpEvent) => void;
}) {
  const eventCancelled = item.status === 'cancelled';
  return (
    <div className="rounded-2xl border border-line bg-panel p-5">
      <div className="flex items-start justify-between gap-4">
        <Link href={`/events/${item.id}`} className="text-lg font-semibold hover:text-gold">
          {item.title}
        </Link>
        {eventCancelled && (
          <span className="rounded-full border border-dashed border-danger/60 px-3 py-1 text-xs text-danger">
            Event cancelled
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">{fmt(item.start_time)}</p>
      <p className="text-sm text-muted">
        {item.venue}, {item.location}
      </p>
      {canCancel && !eventCancelled && (
        <button
          onClick={() => onCancel(item)}
          className="mt-4 rounded-full border border-danger/60 px-4 py-2 text-sm text-danger hover:bg-danger/10"
        >
          Cancel RSVP
        </button>
      )}
    </div>
  );
}

function Section({
  title,
  items,
  empty,
  canCancel,
  onCancel,
}: {
  title: string;
  items: MyRsvpEvent[];
  empty: string;
  canCancel: boolean;
  onCancel: (e: MyRsvpEvent) => void;
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">{title}</h2>
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line p-6 text-center text-muted">{empty}</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <RsvpCard key={i.rsvp_id} item={i} canCancel={canCancel} onCancel={onCancel} />
          ))}
        </div>
      )}
    </section>
  );
}

function MyRsvpsContent() {
  const [data, setData] = useState<MyRsvps | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [target, setTarget] = useState<MyRsvpEvent | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await fetchMyRsvps());
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 403) setError('My RSVPs is for attendees only.');
      else if (err.status === 401) setError('Please log in again.');
      else setError(err.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmCancel() {
    if (!target) return;
    setBusy(true);
    setNotice('');
    try {
      await cancelRsvp(target.id);
      setNotice(`Your RSVP for "${target.title}" was cancelled.`);
    } catch (e) {
      setNotice((e as ApiError).message ?? 'Could not cancel your RSVP.');
    } finally {
      setBusy(false);
      setTarget(null);
      load(); // refresh so the list matches the server
    }
  }

  return (
    <div className="min-h-screen bg-canvas px-6 py-8 text-cream lg:px-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/events" className="text-sm underline hover:text-gold">
          ← Back to Events
        </Link>
        <h1 className="mt-4 text-3xl font-semibold">My RSVPs</h1>

        {loading && <p className="mt-8 text-muted">Loading your RSVPs...</p>}
        {error && (
          <p role="alert" className="mt-8 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-6 rounded-2xl border border-line bg-panel p-4 text-sm">
            {notice}
          </p>
        )}

        {!loading && !error && data && (
          <>
            <Section
              title="Upcoming"
              items={data.upcoming}
              empty="You have no upcoming RSVPs. Browse events to find something."
              canCancel
              onCancel={setTarget}
            />
            <Section
              title="Past"
              items={data.past}
              empty="No past events yet."
              canCancel={false}
              onCancel={setTarget}
            />
          </>
        )}
      </div>

      <ConfirmDialog
        open={target !== null}
        title="Cancel your RSVP?"
        message={
          target
            ? `You will give up your spot for "${target.title}". Someone else will be able to take it.`
            : ''
        }
        confirmLabel="Yes, cancel RSVP"
        cancelLabel="Keep my spot"
        busy={busy}
        onConfirm={confirmCancel}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}

export default function MyRsvpsPage() {
  return (
    <AuthGuard>
      <MyRsvpsContent />
    </AuthGuard>
  );
}
