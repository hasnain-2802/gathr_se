'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

type NavItem = { key: string; label: string; href?: string; icon: ReactNode };

const svg = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

// Bigger icons for the collapse / expand buttons
const bigSvg = { ...svg, width: 24, height: 24, strokeWidth: 2.5 };

const ICONS = {
  explore: (
    <svg {...svg}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </svg>
  ),
  rsvps: (
    <svg {...svg}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  calendar: (
    <svg {...svg}>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  ),
  overview: (
    <svg {...svg}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  ),
  person: (
    <svg {...svg}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0115 0" />
    </svg>
  ),
  logout: (
    <svg {...svg}>
      <path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4M15 8l4 4-4 4M19 12H9" />
    </svg>
  ),
  chevronsLeft: (
    <svg {...bigSvg}>
      <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />
    </svg>
  ),
  chevronsRight: (
    <svg {...bigSvg}>
      <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
    </svg>
  ),
};

const ATTENDEE_NAV: NavItem[] = [
  { key: 'explore', label: 'Explore Events', href: '/events', icon: ICONS.explore },
  { key: 'rsvps', label: 'My RSVPs', href: '/rsvps', icon: ICONS.rsvps },
  { key: 'my-events', label: 'My Events', icon: ICONS.calendar },
];

const ORGANIZER_NAV: NavItem[] = [
  { key: 'overview', label: 'Overview', href: '/dashboard', icon: ICONS.overview },
  { key: 'my-events', label: 'My Events', href: '/dashboard', icon: ICONS.calendar },
  { key: 'rosters', label: 'Attendee Rosters', icon: ICONS.person },
];

// Both props are optional so `<Sidebar />` and `<Sidebar organizerName="..." />` keep working.
export default function Sidebar({
  active,
  organizerName,
}: {
  active?: string;
  organizerName?: string;
}) {
  const pathname = usePathname() ?? '';
  const [collapsed, setCollapsed] = useState(false);
  const [name, setName] = useState(organizerName ?? '');
  const [loaded, setLoaded] = useState(false);
  const [role, setRole] = useState<'organizer' | 'attendee'>(
    pathname.startsWith('/dashboard') ? 'organizer' : 'attendee',
  );

  useEffect(() => {
    const load = () =>
      supabase.auth.getUser().then(({ data }) => {
        setLoaded(true);
        const u = data.user;
        if (!u) return;
        const meta = { ...(u.app_metadata ?? {}), ...(u.user_metadata ?? {}) } as Record<string, string>;
        if (!organizerName) setName(meta.full_name || meta.name || u.email?.split('@')[0] || '');
        if (meta.role === 'organizer' || meta.role === 'attendee') setRole(meta.role);
      });

    load();
    // The My Profile page fires this after a name change so the sidebar updates straight away
    window.addEventListener('gathr:profile-updated', load);
    return () => window.removeEventListener('gathr:profile-updated', load);
  }, [organizerName]);

  const items = role === 'organizer' ? ORGANIZER_NAV : ATTENDEE_NAV;

  // Which item is highlighted: an explicit prop wins, otherwise work it out from the URL.
  const current =
    active ??
    (pathname.startsWith('/profile')
      ? ''
      : pathname.endsWith('/registrations')
        ? 'rosters'
        : pathname.startsWith('/dashboard/events/new')
          ? 'overview'
          : pathname.startsWith('/dashboard/events')
            ? 'my-events'
            : pathname === '/dashboard'
              ? 'overview'
              : pathname.startsWith('/events')
                ? 'explore'
                : pathname.startsWith('/rsvps')
                  ? 'rsvps'
                  : '');

  // Show nothing (instead of "Guest") until we know whether someone is signed in
  const display = name || (loaded ? 'Guest' : '');
  const onProfile = pathname.startsWith('/profile');

  return (
    <aside
      className={`${collapsed ? 'w-[88px]' : 'w-[260px]'} sticky top-4 flex h-[calc(100vh-2rem)] shrink-0 select-none flex-col justify-between rounded-[2rem] bg-white p-4 text-night transition-[width]`}
    >
      <div>
        {/* Logo */}
        <Link
          href={role === 'organizer' ? '/dashboard' : '/events'}
          className={`mb-4 flex items-center gap-3 ${collapsed ? 'justify-center' : 'px-1'}`}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sun font-display text-lg font-extrabold">
            G
          </span>
          {!collapsed && <span className="font-display text-3xl font-extrabold">Gathr</span>}
        </Link>

        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-full bg-oat text-night hover:bg-sun"
          >
            {ICONS.chevronsRight}
          </button>
        )}

        {/* Profile block */}
        <div
          className={`mb-6 flex items-center gap-3 rounded-2xl p-2 ${collapsed ? 'justify-center' : ''} ${onProfile ? 'bg-sun' : ''}`}
        >
          <div className="h-11 w-11 shrink-0 rounded-full bg-blush" />
          {!collapsed && (
            <div className="min-w-0 text-sm leading-snug">
              <p className="min-h-5 truncate">{display}</p>
              <p className="capitalize text-night/60">{role}</p>
              <Link href="/profile" className="text-xs underline">
                My Profile
              </Link>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1.5">
          {items.map((it) => {
            const isActive = it.key === current;
            const base = `flex items-center gap-3 rounded-full py-3 text-sm font-medium ${collapsed ? 'justify-center px-0' : 'px-4'}`;
            const content = (
              <>
                {it.icon}
                {!collapsed && <span>{it.label}</span>}
              </>
            );
            if (!it.href) {
              return (
                <span
                  key={it.key}
                  title={isActive ? undefined : 'Coming soon'}
                  className={`${base} ${isActive ? 'bg-night text-white' : 'cursor-not-allowed text-night/40'}`}
                >
                  {content}
                </span>
              );
            }
            return (
              <Link
                key={it.key}
                href={it.href}
                aria-label={collapsed ? it.label : undefined}
                className={`${base} ${isActive ? 'bg-night text-white' : 'hover:bg-oat'}`}
              >
                {content}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-2">
        {!collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="grid h-11 w-11 place-items-center self-start rounded-full bg-oat text-night hover:bg-sun"
          >
            {ICONS.chevronsLeft}
          </button>
        )}
        <button
          type="button"
          onClick={async () => {
            // Sign out of Supabase first, otherwise it keeps the session alive in the background.
            await supabase.auth.signOut();
            localStorage.removeItem('access_token');
            localStorage.removeItem('gathr_token');
            window.location.href = '/login';
          }}
          aria-label="Log out"
          className={`flex items-center gap-3 rounded-full py-3 text-sm font-medium hover:bg-oat ${collapsed ? 'justify-center px-0' : 'px-4'}`}
        >
          {ICONS.logout}
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
}