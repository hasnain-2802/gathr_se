'use client';
import { useState, FormEvent, ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import EventImageField, { uploadEventImage } from '@/components/organizer/EventImageField';
import { API, getToken } from '@/lib/api';

const CATEGORIES = ['music', 'sports', 'workshops', 'food', 'tech'];

const inputBase =
  'rounded-2xl border-[1.5px] border-night bg-white px-4 py-3 text-sm outline-none placeholder:text-night/50 focus:ring-2 focus:ring-lilac';
const input = `w-full ${inputBase}`;

const empty = {
  title: '', category: '', capacity: '', date: '', startTime: '', endTime: '',
  venue: '', location: '', description: '',
};

function Row({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[170px_1fr]">
      <label htmlFor={htmlFor} className="text-sm font-bold sm:pt-3">{label}</label>
      <div>{children}</div>
    </div>
  );
}

export default function CreateEventPage() {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const bind = (k: keyof typeof empty) => ({
    id: k,
    value: form[k],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Local (Pakistan) time -> UTC ISO strings for the API
    const start = new Date(`${form.date}T${form.startTime}`);
    const end = new Date(`${form.date}T${form.endTime}`);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return setError('Pick a valid date and times');
    if (end <= start) return setError('End time must be after start time');
    if (start <= new Date()) return setError('Start time must be in the future');
    const capacity = Number(form.capacity);
    if (!Number.isInteger(capacity) || capacity <= 0)
      return setError('Max seats must be a whole number greater than 0');

    setLoading(true);
    try {
      // Upload the cover image first (if one was picked) and send its public URL with the event
      const image_url = imageFile ? await uploadEventImage(imageFile) : undefined;
      const res = await fetch(`${API}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          venue: form.venue,
          location: form.location,
          capacity,
          category: form.category,
          ...(image_url ? { image_url } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) return setError(json.message ?? 'Something went wrong');
      setSuccess(`"${json.data.title}" is published and now appears in the discovery feed.`);
      setForm(empty);
      setImageFile(null);
    } catch (err) {
      setError(
        err instanceof Error && err.message.startsWith('Image upload')
          ? err.message
          : 'Network error. Is the backend running?',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <Link href="/dashboard" className="text-sm font-bold underline">
          ← Back to Dashboard
        </Link>
        <h1 className="anim-title mb-6 mt-4 font-display text-5xl font-extrabold tracking-tight">Create New Event</h1>

        <form onSubmit={handleSubmit} className="anim-fade-up flex max-w-4xl flex-col gap-5 rounded-[2rem] bg-white p-8">
          {error && <p role="alert" className="anim-shake rounded-2xl border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-2xl border border-night/20 bg-mint p-3 text-sm">{success}</p>}

          <Row label="Event Title:" htmlFor="title">
            <input {...bind('title')} className={input} maxLength={120} required
                   placeholder="e.g., Intro to React & Tailwind" />
          </Row>

          <Row label="Category:" htmlFor="category">
            <div className="flex items-center gap-3">
              <select {...bind('category')} className={`${input} flex-1`} required>
                <option value="">Select Category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
              <label htmlFor="capacity" className="whitespace-nowrap text-sm font-bold">Max Seats:</label>
              <input {...bind('capacity')} className={`w-24 ${inputBase}`} type="number" min={1} step={1}
                     required placeholder="50" />
            </div>
          </Row>

          <Row label="Date & Time:" htmlFor="date">
            <div className="flex flex-wrap items-center gap-3">
              <input {...bind('date')} className={`min-w-[150px] flex-1 ${inputBase}`} type="date" required />
              <input {...bind('startTime')} aria-label="Start time" className={`min-w-[120px] flex-1 ${inputBase}`} type="time" required />
              <span className="text-sm font-bold">to</span>
              <input {...bind('endTime')} aria-label="End time" className={`min-w-[120px] flex-1 ${inputBase}`} type="time" required />
            </div>
          </Row>

          <Row label="Venue/Location:" htmlFor="venue">
            <input {...bind('venue')} className={input} required placeholder="Auditorium A, Hall 3" />
          </Row>

          <Row label="Area / City:" htmlFor="location">
            <input {...bind('location')} className={input} required placeholder="e.g., Clifton (used for feed filtering)" />
          </Row>

          <Row label="Cover Image:" htmlFor="image">
            <EventImageField file={imageFile} onFileChange={setImageFile} onError={setError} />
          </Row>

          <Row label="Description & Requirements:" htmlFor="description">
            <textarea {...bind('description')} className={input} rows={6} required
                      placeholder="Enter event details, agenda, speaker info, etc..." />
          </Row>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => router.back()}
                    className="rounded-full border-[1.5px] border-night px-6 py-3 text-sm font-bold hover:bg-oat">
              Cancel
            </button>
            <button type="button" disabled title="Drafts are not supported by the API yet"
                    className="rounded-full bg-powder px-6 py-3 text-sm font-bold opacity-60">
              Save Draft
            </button>
            <button disabled={loading}
                    className="rounded-full bg-night px-6 py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60">
              {loading ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
