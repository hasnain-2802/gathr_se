'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ApiError, cancelRsvp, fetchMyRsvps } from '@/lib/api';
import type { MyRsvp } from '@/lib/api';
import Sidebar from '@/components/shared/Sidebar';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { CategoryIcon, capitalize, categoryBg } from '@/components/shared/CategoryStyle';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export default function MyRsvpsPage() {
  const [rsvps, setRsvps] = useState<MyRsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<MyRsvp | null>(null);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let ignore = false;
    fetchMyRsvps()
      .then((list) => {
        if (!ignore) setRsvps(list);
      })
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.status === 401) setError('Please log in to see your RSVPs.');
        else setError(e.message ?? 'Something went wrong.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function handleCancel(rsvp: MyRsvp) {
    const eventId = rsvp.event.id;
    setCancellingId(eventId);
    setError('');
    setSuccess('');
    try {
      await cancelRsvp(eventId);
      setRsvps((prev) => prev.filter((r) => r.event.id !== eventId));
      setSuccess(`Your RSVP for "${rsvp.event.title}" has been cancelled.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not cancel your RSVP.');
    } finally {
      setCancellingId(null);
      setConfirming(null);
    }
  }

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar active="rsvps" />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <h1 className="font-display text-5xl font-extrabold tracking-tight">My RSVPs</h1>
        <p className="mt-2 text-night/60">Events you&apos;ve registered for.</p>

        {loading && <p className="mt-8">Loading your RSVPs...</p>}

        {success && (
          <p role="status" className="mt-8 max-w-xl rounded-2xl border border-night/20 bg-mint p-4 text-sm font-bold">
            {success}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-8 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && rsvps.length === 0 && (
          <div className="mt-8 max-w-xl rounded-[2rem] bg-white p-8">
            <p className="text-lg font-bold">You haven&apos;t RSVPed to any events yet.</p>
            <p className="mt-1 text-night/60">Find something you like and register in one click.</p>
            <Link
              href="/events"
              className="mt-5 inline-flex h-12 items-center justify-center rounded-full bg-night px-6 font-bold text-white hover:opacity-90"
            >
              Explore Events
            </Link>
          </div>
        )}

        {rsvps.length > 0 && (
          <ul className="mt-8 grid max-w-6xl gap-6 md:grid-cols-2 xl:grid-cols-3">
            {rsvps.map((rsvp) => {
              const { rsvp_id, event } = rsvp;
              return (
              <li key={rsvp_id} className="flex flex-col overflow-hidden rounded-[2rem] bg-white">
                <Link href={`/events/${event.id}`} className="block">
                  <div className={`relative flex h-40 items-center justify-center overflow-hidden ${categoryBg(event.category)}`}>
                    <span className="absolute left-4 top-4 z-10 rounded-full border-[1.5px] border-night bg-white px-3 py-1 text-xs font-bold">
                      {capitalize(event.category)}
                    </span>
                    {event.image_url ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={event.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      </>
                    ) : (
                      <div className="relative flex h-24 w-40 items-center justify-center rounded-2xl bg-night text-powder">
                        <CategoryIcon category={event.category} size={48} />
                      </div>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-6">
                  {event.status === 'cancelled' && (
                    <p className="mb-2 inline-block self-start rounded-full border border-dashed border-red-500 px-3 py-1 text-xs text-red-600">
                      This event has been cancelled
                    </p>
                  )}
                  <h2 className="font-display text-2xl font-extrabold leading-tight">{event.title}</h2>
                  <p className="mt-2 text-sm">
                    {fmtDate(event.start_time)} · {fmtTime(event.start_time)} – {fmtTime(event.end_time)}
                  </p>
                  <p className="text-sm text-night/70">
                    {event.venue}
                    {event.location ? `, ${event.location}` : ''}
                  </p>

                  <div className="mt-auto flex items-center justify-between pt-5">
                    <Link href={`/events/${event.id}`} className="text-sm font-bold underline">
                      View event
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setSuccess('');
                        setConfirming(rsvp);
                      }}
                      disabled={cancellingId === event.id}
                      className="rounded-full border-2 border-night px-4 py-2 text-sm font-bold hover:bg-oat disabled:opacity-60"
                    >
                      {cancellingId === event.id ? 'Cancelling...' : 'Cancel RSVP'}
                    </button>
                  </div>
                </div>
              </li>
              );
            })}
          </ul>
        )}

        <ConfirmDialog
          open={confirming !== null}
          title="Cancel your RSVP?"
          message={
            confirming
              ? `Your spot for "${confirming.event.title}" will be released. The event itself is not affected.`
              : ''
          }
          confirmLabel="Yes, cancel RSVP"
          cancelLabel="Keep my spot"
          busyLabel="Cancelling..."
          busy={cancellingId !== null}
          onConfirm={() => confirming && handleCancel(confirming)}
          onCancel={() => setConfirming(null)}
        />
      </main>
    </div>
  );
}
