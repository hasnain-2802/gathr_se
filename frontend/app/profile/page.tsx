'use client';

// My Profile: account info, role / intent setting and RSVP stats.
// Same page for attendees and organizers; the tiles and the role label change.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import Sidebar from '@/components/shared/Sidebar';
import { supabase } from '@/lib/supabaseClient';
import { ApiError } from '@/lib/api';
import { fetchProfile, updateProfile, updateRole } from '@/lib/profile';
import type { Profile, Role } from '@/lib/profile';

type Field = 'name' | 'org' | 'email' | 'password' | 'role';

const ROLE_LABEL: Record<Role, string> = { attendee: 'Attendee', organizer: 'Organizer' };
const INTENT_LABEL: Record<Role, string> = { attendee: 'Attend Events', organizer: 'Host Events' };

const inputClass =
  'h-12 w-full rounded-2xl border-[1.5px] border-night bg-white px-4 text-sm outline-none read-only:text-night/60 focus:ring-2 focus:ring-lilac';

// One row of the "Account info" card: label | value or editor | Edit / Change (or Save / Cancel)
function FieldRow({
  label,
  actionLabel,
  editing,
  saving,
  onStart,
  onCancel,
  onSave,
  children,
}: {
  label: string;
  actionLabel: 'Edit' | 'Change';
  editing: boolean;
  saving: boolean;
  onStart: () => void;
  onCancel: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[110px_1fr_auto] items-center gap-4 sm:grid-cols-[150px_1fr_auto]">
      <span className="text-sm font-bold">{label}</span>
      {children}
      {editing ? (
        <span className="flex gap-3 text-sm font-bold">
          <button type="button" onClick={onSave} disabled={saving} className="underline disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button type="button" onClick={onCancel} disabled={saving} className="text-night/60 underline">
            Cancel
          </button>
        </span>
      ) : (
        <button type="button" onClick={onStart} className="text-sm font-bold underline">
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editing, setEditing] = useState<Field | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    let ignore = false;
    fetchProfile()
      .then((p) => {
        if (!ignore) setProfile(p);
      })
      .catch((e) => {
        if (ignore) return;
        if (e instanceof ApiError && e.status === 401) setError('Please log in to see your profile.');
        else setError(e.message ?? 'Something went wrong.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  function start(field: Field, initial: string) {
    setError('');
    setNotice('');
    setDraft(initial);
    setEditing(field);
  }

  function cancel() {
    setEditing(null);
    setDraft('');
    setError('');
  }

  async function save() {
    if (!profile || !editing) return;
    setError('');
    setNotice('');
    const value = draft.trim();
    setSaving(true);

    try {
      if (editing === 'name') {
        if (!value) throw new Error('Please enter your name.');
        const saved = await updateProfile({ full_name: value });
        setProfile({ ...profile, full_name: saved.full_name ?? value });
        window.dispatchEvent(new Event('gathr:profile-updated')); // refresh the sidebar name
        setNotice('Name updated.');
      } else if (editing === 'org') {
        const saved = await updateProfile({ organization_name: value });
        setProfile({ ...profile, organization_name: saved.organization_name ?? null });
        setNotice('Organization name updated.');
      } else if (editing === 'email') {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error('Please enter a valid email address.');
        const { error: e } = await supabase.auth.updateUser({ email: value.toLowerCase() });
        if (e) throw new Error(e.message);
        setNotice(`We sent a confirmation link to ${value}. Your email changes once you confirm it.`);
      } else if (editing === 'password') {
        if (draft.length < 8) throw new Error('Password must be at least 8 characters.');
        const { error: e } = await supabase.auth.updateUser({ password: draft });
        if (e) throw new Error(e.message);
        setNotice('Password changed.');
      } else if (editing === 'role') {
        const next = draft as Role;
        if (next !== 'attendee' && next !== 'organizer') throw new Error('Please choose a role.');
        if (next !== profile.role) {
          const ok = window.confirm(
            next === 'organizer'
              ? 'Switch to hosting events? You will get the organizer dashboard instead of the attendee view.'
              : 'Switch to attending events? You will lose access to the organizer dashboard (your events stay saved).',
          );
          if (!ok) {
            setSaving(false);
            return;
          }
          await updateRole(next);
          await supabase.auth.refreshSession();
          // Go to the home page of the new role so the sidebar and pages match it
          window.location.href = next === 'organizer' ? '/dashboard' : '/events';
          return;
        }
      }
      setEditing(null);
      setDraft('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  const role = profile?.role ?? null;
  const tiles =
    role === 'organizer'
      ? [
          { label: 'Total Events', value: profile?.stats.total_events ?? 0, bg: 'bg-sun' },
          { label: 'Total RSVPs', value: profile?.stats.total_rsvps ?? 0, bg: 'bg-blush' },
        ]
      : [
          { label: 'Upcoming RSVPs', value: profile?.stats.upcoming_rsvps ?? 0, bg: 'bg-sun' },
          { label: 'Past Attended', value: profile?.stats.past_attended ?? 0, bg: 'bg-blush' },
        ];

  const rowProps = (field: Field, initial: string) => ({
    editing: editing === field,
    saving,
    onStart: () => start(field, initial),
    onCancel: cancel,
    onSave: save,
  });

  return (
    <div className="flex min-h-screen gap-6 bg-oat p-4 font-sans text-night">
      <Sidebar />

      <main className="min-w-0 flex-1 py-4 pr-4">
        <h1 className="anim-title font-display text-5xl font-extrabold tracking-tight">My Profile</h1>
        <p className="mt-2 text-night/70">Your account information.</p>

        {loading && <p className="anim-pulse mt-8">Loading your profile...</p>}

        {error && (
          <p role="alert" className="anim-shake mt-6 max-w-3xl rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}{' '}
            {error.startsWith('Please log in') && (
              <Link href="/login" className="font-bold underline">
                Log in
              </Link>
            )}
          </p>
        )}

        {notice && (
          <p role="status" className="mt-6 max-w-3xl rounded-2xl border border-night/20 bg-mint p-4 text-sm">
            {notice}
          </p>
        )}

        {profile && (
          <div className="mt-6 grid max-w-5xl gap-6 lg:grid-cols-[360px_1fr]">
            {/* Left: avatar card + stat tiles */}
            <div>
              <section className="anim-fade-up rounded-[2rem] bg-lilac p-8 text-center">
                <div className="mx-auto h-36 w-36 rounded-full bg-white" />
                <h2 className="mt-5 break-words font-display text-3xl font-extrabold leading-tight">
                  {profile.full_name || 'Your Name'}
                </h2>
                {role && (
                  <span className="mt-3 inline-block rounded-full border-[1.5px] border-night bg-white px-3 py-1 text-xs font-bold">
                    {ROLE_LABEL[role]}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => start('name', profile.full_name)}
                  className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-night text-sm font-bold text-white hover:opacity-90"
                >
                  Edit Profile
                </button>
              </section>

              <div className="mt-3 grid grid-cols-2 gap-3">
                {tiles.map((t) => (
                  <div key={t.label} className={`rounded-[1.5rem] p-5 ${t.bg}`}>
                    <p className="text-sm text-night/70">{t.label}</p>
                    <p className="mt-1 font-display text-6xl font-extrabold leading-none">{t.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: account info */}
            <section className="anim-fade-up h-fit rounded-[2rem] bg-white p-8">
              <h2 className="mb-6 text-xs font-bold uppercase tracking-[0.15em]">Account info</h2>

              <div className="flex flex-col gap-5">
                <FieldRow label="Full name" actionLabel="Edit" {...rowProps('name', profile.full_name)}>
                  <input
                    value={editing === 'name' ? draft : profile.full_name}
                    onChange={(e) => setDraft(e.target.value)}
                    readOnly={editing !== 'name'}
                    maxLength={100}
                    placeholder="Your name"
                    aria-label="Full name"
                    className={inputClass}
                  />
                </FieldRow>

                <FieldRow label="Email address" actionLabel="Edit" {...rowProps('email', profile.email)}>
                  <input
                    type="email"
                    value={editing === 'email' ? draft : profile.email}
                    onChange={(e) => setDraft(e.target.value)}
                    readOnly={editing !== 'email'}
                    aria-label="Email address"
                    className={inputClass}
                  />
                </FieldRow>

                <FieldRow label="Password" actionLabel="Change" {...rowProps('password', '')}>
                  <input
                    type="password"
                    value={editing === 'password' ? draft : '••••••••'}
                    onChange={(e) => setDraft(e.target.value)}
                    readOnly={editing !== 'password'}
                    placeholder="New password (8+ characters)"
                    autoComplete="new-password"
                    aria-label="Password"
                    className={inputClass}
                  />
                </FieldRow>

                <FieldRow label="I want to" actionLabel="Change" {...rowProps('role', role ?? 'attendee')}>
                  {editing === 'role' ? (
                    <select
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      aria-label="I want to"
                      className={inputClass}
                    >
                      <option value="attendee">Attend Events</option>
                      <option value="organizer">Host Events</option>
                    </select>
                  ) : (
                    <input
                      value={role ? INTENT_LABEL[role] : ''}
                      readOnly
                      aria-label="I want to"
                      className={inputClass}
                    />
                  )}
                </FieldRow>

                {role === 'organizer' && (
                  <FieldRow
                    label="Organization"
                    actionLabel="Edit"
                    {...rowProps('org', profile.organization_name ?? '')}
                  >
                    <input
                      value={editing === 'org' ? draft : profile.organization_name ?? ''}
                      onChange={(e) => setDraft(e.target.value)}
                      readOnly={editing !== 'org'}
                      maxLength={120}
                      placeholder="Shown as “Hosted by” on your events"
                      aria-label="Organization name"
                      className={inputClass}
                    />
                  </FieldRow>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
