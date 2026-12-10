'use client';

import { Suspense, useEffect, useState, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import EventImageField, { uploadEventImage } from '@/components/organizer/EventImageField';
import { ApiError, fetchEvent, updateEvent } from '@/lib/api';
import type { OrganizerEvent, UpdateEventPayload } from '@/lib/api';

const CATEGORIES = ['music', 'sports', 'workshops', 'food', 'tech'];

const inputBase =
  'rounded-2xl border-[1.5px] border-night bg-white px-4 py-3 text-sm outline-none placeholder:text-night/50 focus:ring-2 focus:ring-lilac';
const inputStyles = `w-full ${inputBase}`;

function Row({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[170px_1fr] items-start">
      <label htmlFor={htmlFor} className="text-sm font-bold sm:pt-3">
        {label}
      </label>
      <div>{children}</div>
    </div>
  );
}

function EditEventContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [event, setEvent] = useState<OrganizerEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states matching Page 10
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [capacity, setCapacity] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [venue, setVenue] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);

    fetchEvent(params.id)
      .then((ev) => {
        if (ignore) return;
        setEvent(ev);
        setTitle(ev.title);
        setCategory(ev.category.toLowerCase());
        setCapacity(String(ev.capacity));
        setVenue(ev.venue);
        setLocation(ev.location);
        setDescription(ev.description);

        // Parse ISO start/end into date, time
        const start = new Date(ev.start_time);
        const end = new Date(ev.end_time);
        const pad = (n: number) => n.toString().padStart(2, '0');

        setDate(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
        setStartTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
        setEndTime(`${pad(end.getHours())}:${pad(end.getMinutes())}`);
      })
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError) setError(e.message);
        else setError('Failed to load event details.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [params.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setError('Please provide a valid date and times');
      return;
    }
    if (end <= start) {
      setError('End time must be after start time');
      return;
    }

    const capNum = parseInt(capacity, 10);
    if (!Number.isInteger(capNum) || capNum <= 0) {
      setError('Max seats must be a whole number greater than 0');
      return;
    }

    if (event && capNum < (event.rsvp_count || 0)) {
      setError(`Capacity cannot be lower than current confirmed RSVPs (${event.rsvp_count})`);
      return;
    }

    setSaving(true);
    try {
      // Only upload when a new image was picked; otherwise the current image is kept
      const image_url = imageFile ? await uploadEventImage(imageFile) : undefined;
      const payload = {
        title: title.trim(),
        description: description.trim(),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        venue: venue.trim(),
        location: location.trim(),
        capacity: capNum,
        category: category.trim(),
        ...(image_url ? { image_url } : {}),
      } as UpdateEventPayload;

      const updated = await updateEvent(params.id, payload);
      setEvent(updated);
      setImageFile(null);
      setSuccess(`"${updated.title}" was updated successfully.`);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else if (err instanceof Error && err.message.startsWith('Image upload')) setError(err.message);
      else setError('Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <Link href="/dashboard" className="text-sm font-bold underline">
          ← Back to Dashboard
        </Link>

        <h1 className="anim-title mb-6 mt-4 font-display text-5xl font-extrabold tracking-tight">Edit Event</h1>

        {loading ? (
          <p className="anim-pulse py-10">Loading event details...</p>
        ) : (
          <form onSubmit={handleSubmit} className="anim-fade-up flex max-w-4xl flex-col gap-5 rounded-[2rem] bg-white p-8">
            {error && (
              <p role="alert" className="anim-shake rounded-2xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-700">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="rounded-2xl border border-night/20 bg-mint p-3.5 text-sm">
                {success}
              </p>
            )}

            <Row label="Event Title:" htmlFor="title">
              <input
                id="title"
                type="text"
                maxLength={120}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Intro to React & Tailwind"
                className={inputStyles}
              />
              <p className="mt-1 text-xs text-night/50">{title.length}/120 characters</p>
            </Row>

            <Row label="Category:" htmlFor="category">
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <select
                  id="category"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`${inputStyles} flex-1 capitalize`}
                >
                  <option value="">Select Category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <label htmlFor="capacity" className="whitespace-nowrap text-sm font-bold">
                    Max Seats:
                  </label>
                  <input
                    id="capacity"
                    type="number"
                    min={event?.rsvp_count || 1}
                    required
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className={`w-24 text-center ${inputBase}`}
                  />
                </div>
              </div>
              {event && (
                <p className="mt-1.5 text-xs text-night/60">
                  Confirmed RSVPs: <span className="font-bold">{event.rsvp_count}</span> (capacity cannot be lowered below this count).
                </p>
              )}
            </Row>

            <Row label="Date & Time:" htmlFor="date">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id="date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`min-w-[150px] flex-1 ${inputBase}`}
                />
                <input
                  id="startTime"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={`min-w-[120px] flex-1 ${inputBase}`}
                />
                <span className="text-sm font-bold">to</span>
                <input
                  id="endTime"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={`min-w-[120px] flex-1 ${inputBase}`}
                />
              </div>
            </Row>

            <Row label="Venue/Location:" htmlFor="venue">
              <input
                id="venue"
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Auditorium A, Hall 3"
                className={inputStyles}
              />
            </Row>

            <Row label="Area / City:" htmlFor="location">
              <input
                id="location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Clifton (used for feed filtering)"
                className={inputStyles}
              />
            </Row>

            <Row label="Cover Image:" htmlFor="image">
              <EventImageField
                file={imageFile}
                onFileChange={setImageFile}
                existingUrl={(event as { image_url?: string | null } | null)?.image_url}
                onError={setError}
              />
            </Row>

            <Row label="Description & Requirements:" htmlFor="description">
              <textarea
                id="description"
                rows={6}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter event details, agenda, speaker info, etc..."
                className={inputStyles}
              />
            </Row>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="rounded-full border-[1.5px] border-night px-6 py-3 text-sm font-bold hover:bg-oat"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-night px-6 py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

// Next.js (cacheComponents) needs runtime data to sit inside <Suspense>
export default function EditEventPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-oat" />}>
      <EditEventContent />
    </Suspense>
  );
}