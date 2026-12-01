'use client';

// Event detail page: full description, date/time, venue address, capacity, category.
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError, fetchEvent } from '@/lib/api';
import type { OrganizerEvent } from '@/types/event';
import RsvpButton from '@/components/RsvpButton';
import { supabase } from '@/lib/supabaseClient';

// GET /events/:id also returns the organizer's name
type EventDetail = OrganizerEvent & { organizer_name: string | null };

const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";

// Change this if your login page lives at a different path
const LOGIN_PATH = '/login';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1';

const GRADIENTS = [
  'linear-gradient(135deg, #6b2f22 0%, #3a2216 50%, #1a1511 100%)',
  'linear-gradient(135deg, #7a5a22 0%, #3a2c16 50%, #1a1511 100%)',
  'linear-gradient(135deg, #3d5675 0%, #232c3a 50%, #1a1511 100%)',
  'linear-gradient(135deg, #3f5a26 0%, #26301a 50%, #1a1511 100%)',
  'linear-gradient(135deg, #6b5c47 0%, #3a3126 50%, #1a1511 100%)',
];

const gradientFor = (category: string) => {
  let hash = 0;
  for (const ch of category) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
};

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export default function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);

  // Role comes from the server (verified token), never from client-editable metadata
  useEffect(() => {
    let ignore = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        router.replace(LOGIN_PATH); // not logged in
        return;
      }
      try {
        const res = await fetch(`${API_URL}/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (res.status === 401) {
          router.replace(LOGIN_PATH); // token invalid or expired
          return;
        }
        if (res.ok && !ignore) {
          const body = await res.json();
          setRole(body?.data?.role ?? null);
        }
      } catch {
        // Network error: leave role as null, so no role-specific buttons are shown
      }
    })();
    return () => {
      ignore = true;
    };
  }, [router]);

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

  const row = (label: string, value: React.ReactNode) => (
    <div className="border-b border-line py-3 last:border-b-0">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-cream">{value}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas px-6 py-8 text-cream lg:px-12">
      <Link href="/events" className="text-sm underline hover:text-gold">
        ← Back to Events
      </Link>

      {loading && <p className="mt-8 text-muted">Loading event...</p>}

      {error && (
        <p role="alert" className="mt-8 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          {error}
        </p>
      )}

      {event && (
        <div className="mt-6 grid max-w-6xl gap-6 lg:grid-cols-[1fr_340px]">
          {/* Left: banner, title, description */}
          <article className="overflow-hidden rounded-3xl border border-line bg-panel">
            <div className="relative h-52" style={{ background: gradientFor(event.category) }}>
              <span className="absolute left-5 top-5 rounded-full bg-cream px-3 py-1 text-xs font-medium text-panel">
                {capitalize(event.category)}
              </span>
            </div>
            <div className="p-8">
              {event.status === 'cancelled' && (
                <p className="mb-4 inline-block rounded-full border border-dashed border-danger/60 px-3 py-1 text-xs text-danger">
                  This event has been cancelled
                </p>
              )}
              <h1 className="text-4xl font-semibold" style={{ fontFamily: SERIF }}>
                {event.title}
              </h1>
              {event.organizer_name && <p className="mt-2 text-muted">Hosted by {event.organizer_name}</p>}

              <h2 className="mt-8 text-xs font-bold uppercase tracking-wider text-muted">About this event</h2>
              <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{event.description}</p>
            </div>
          </article>

          {/* Right: details + RSVP */}
          <aside className="h-fit rounded-3xl border border-line bg-panel p-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">Event details</h2>
            <div className="mt-2">
              {row('Date', fmtDate(event.start_time))}
              {row('Time', `${fmtTime(event.start_time)} – ${fmtTime(event.end_time)}`)}
              {row(
                'Venue',
                <>
                  {event.venue}
                  <span className="block text-sm text-muted">{event.location}</span>
                </>,
              )}
              {row('Capacity', `${event.capacity} seats`)}
              {row('Category', capitalize(event.category))}
            </div>

            <div className="mt-4">
              {role === 'attendee' && event.status === 'active' && <RsvpButton eventId={event.id} />}
              {role === 'organizer' && (
                <Link
                  href={`/dashboard/events/${event.id}/edit`}
                  className="block w-full rounded-full bg-brand px-6 py-3 text-center font-bold uppercase tracking-wide text-cream"
                >
                  Edit event
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}