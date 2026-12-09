'use client';

// Event detail page: full description, date/time, venue address, capacity, category.
import { Suspense, use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ApiError, fetchEvent } from '@/lib/api';
import type { OrganizerEvent } from '@/types/event';
import RsvpButton from '@/components/attendee/RsvpButton';
import Sidebar from '@/components/shared/Sidebar';
import { CategoryIcon, capitalize, categoryBg } from '@/components/shared/CategoryStyle';
import { supabase } from '@/lib/supabaseClient';

// GET /events/:id also returns the organizer's name
type EventDetail = OrganizerEvent & { organizer_name: string | null; image_url?: string | null };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

function EventDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      setRole((u?.app_metadata?.role as string) || (u?.user_metadata?.role as string) || null);
    });
  }, []);

  useEffect(() => {
    let ignore = false;
    fetchEvent(id)
      .then((e) => {
        if (!ignore) setEvent(e as EventDetail);
      })
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.status === 401) setError('Please log in to view this event.');
        else if (e instanceof ApiError && (e.status === 404 || e.status === 400)) setError('This event could not be found.');
        else setError(e.message ?? 'Something went wrong.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar active="explore" />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <Link href="/events" className="text-sm font-bold underline">
          ← Back to Events
        </Link>

        {loading && <p className="anim-pulse mt-8">Loading event...</p>}

        {error && (
          <p role="alert" className="anim-shake mt-8 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {event && (
          <div className="mt-6 grid max-w-6xl gap-6 lg:grid-cols-[1fr_340px]">
            {/* Left: banner, title, description */}
            <article className="anim-fade-up overflow-hidden rounded-[2rem] bg-white">
              <div className={`relative flex h-60 items-center justify-center overflow-hidden ${categoryBg(event.category)}`}>
                <span className="absolute -left-10 bottom-[-60px] h-40 w-40 rounded-full bg-white/30" />
                <span className="absolute -right-8 -top-10 h-44 w-44 rounded-full bg-white/30" />
                <span className="absolute left-5 top-5 z-10 rounded-full border-[1.5px] border-night bg-white px-3 py-1 text-xs font-bold">
                  {capitalize(event.category)}
                </span>
                {event.image_url ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={event.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  </>
                ) : (
                  <div className="relative flex h-36 w-56 items-center justify-center rounded-3xl bg-night text-powder">
                    <CategoryIcon category={event.category} size={72} />
                  </div>
                )}
              </div>

              <div className="p-8">
                {event.status === 'cancelled' && (
                  <p className="mb-4 inline-block rounded-full border border-dashed border-red-500 px-3 py-1 text-xs text-red-600">
                    This event has been cancelled
                  </p>
                )}
                <h1 className="anim-title font-display text-5xl font-extrabold tracking-tight">{event.title}</h1>
                {event.organizer_name && <p className="mt-2 text-night/60">Hosted by {event.organizer_name}</p>}

                <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.15em]">About this event</h2>
                <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{event.description}</p>
              </div>
            </article>

            {/* Right: details + RSVP */}
            <aside className="anim-pop h-fit rounded-[2rem] bg-sun p-6">
              <h2 className="text-xs font-bold uppercase tracking-[0.15em]">Event details</h2>
              <div className="mt-4 space-y-4 text-lg">
                <p>{fmtDate(event.start_time)}</p>
                <p>
                  {fmtTime(event.start_time)} – {fmtTime(event.end_time)}
                </p>
                <p>
                  {event.venue}
                  <span className="block text-sm text-night/70">{event.location}</span>
                </p>
                {role !== 'attendee' && <p>{event.capacity} seats</p>}
              </div>

              <div className="mt-6">
                {role === 'attendee' && event.status === 'active' && <RsvpButton eventId={event.id} />}
                {role === 'organizer' && (
                  <Link
                    href={`/dashboard/events/${event.id}/edit`}
                    className="flex h-14 w-full items-center justify-center rounded-full bg-night font-bold uppercase tracking-wide text-white hover:opacity-90"
                  >
                    Edit event
                  </Link>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

// Suspense boundary: Next.js 16 needs one around the component that reads the route params with use(params)
export default function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen bg-oat p-4 font-sans text-night">
          <p className="anim-pulse m-auto">Loading event...</p>
        </div>
      }
    >
      <EventDetailContent params={params} />
    </Suspense>
  );
}