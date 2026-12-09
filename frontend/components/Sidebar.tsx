'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';


export default function Sidebar({ organizerName = 'Organizer' }: { organizerName?: string }) {
  const pathname = usePathname();

  const isOverview = pathname === '/dashboard';
  const isRoster = pathname.endsWith('/registrations') || pathname.startsWith('/dashboard/attendees'); // GTR-44 roster page
  const isEvents = pathname.startsWith('/dashboard/events') && !isRoster;

  return (
    <aside className="w-64 shrink-0 flex flex-col justify-between p-6 min-h-screen bg-ink text-cream select-none">
      <div>
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center font-bold text-lg text-cream shadow-[0_0_15px_rgba(212,84,59,0.5)]">
            G
          </div>
          <span className="font-serif text-3xl font-normal tracking-wide">Gathr</span>
        </Link>

        {/* User Card */}
        <div className="bg-panel/80 border border-line rounded-2xl p-4 mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky text-ink font-bold flex items-center justify-center text-sm shadow-[0_0_10px_rgba(156,188,226,0.4)]">
            {organizerName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{organizerName}</p>
            <p className="text-xs text-muted">Organizer</p>
            <Link href="/profile" className="text-[11px] text-sky hover:underline">
              My Profile
            </Link>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-2">
          <Link
            href="/dashboard"
            className={`flex items-center px-4 py-3 rounded-full text-sm font-medium transition-all ${
              isOverview && !pathname.includes('/events')
                ? 'bg-brand text-cream shadow-[0_0_20px_rgba(212,84,59,0.5)] font-semibold'
                : 'text-muted hover:text-cream hover:bg-white/5'
            }`}
          >
            Overview
          </Link>
          <Link
            href="/dashboard"
            className={`flex items-center px-4 py-3 rounded-full text-sm font-medium transition-all ${
              isEvents
                ? 'bg-brand text-cream shadow-[0_0_20px_rgba(212,84,59,0.5)] font-semibold'
                : 'text-muted hover:text-cream hover:bg-white/5'
            }`}
          >
            My Events
          </Link>
          {/* GTR-44: pick an event, then open its attendee list */}
          <Link
            href="/dashboard/attendees"
            className={`flex items-center px-4 py-3 rounded-full text-sm font-medium transition-all ${
              isRoster
                ? 'bg-brand text-cream shadow-[0_0_20px_rgba(212,84,59,0.5)] font-semibold'
                : 'text-muted hover:text-cream hover:bg-white/5'
            }`}
          >
            Attendee Rosters
          </Link>
        </nav>
      </div>

      {/* Logout */}
      <div className="pt-6">
        <button
        type="button"
          onClick={async() => {
            await supabase.auth.signOut(); {/*if we delete tokens without calling this,supabase still thinks the session is active in teh background*/}
            if (typeof window !== 'undefined') {
              localStorage.removeItem('access_token');
              localStorage.removeItem('gathr_token');
              window.location.href = '/login';
            } 
          }}
          className="text-xs text-muted hover:text-cream transition-colors"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}
