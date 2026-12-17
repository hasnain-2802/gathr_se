'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

type NavItem = {
  key: string;
  label: string;
  href: string;
  icon: ReactNode;
};

const svg = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
};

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
  {
    key: 'explore',
    label: 'Explore Events',
    href: '/events',
    icon: ICONS.explore,
  },
  {
    key: 'rsvps',
    label: 'My RSVPs',
    href: '/rsvps',
    icon: ICONS.rsvps,
  },
  {
    key: 'my-events',
    label: 'My Events',
    href: '/my-events',
    icon: ICONS.calendar,
  },
];

const ORGANIZER_NAV: NavItem[] = [
  {
    key: 'overview',
    label: 'Overview',
    href: '/dashboard',
    icon: ICONS.overview,
  },
  {
    key: 'my-events',
    label: 'My Events',
    href: '/dashboard/events',
    icon: ICONS.calendar,
  },
  {
    key: 'rosters',
    label: 'Attendee Rosters',
    href: '/dashboard/rosters',
    icon: ICONS.person,
  },
];

export default function Sidebar({
  active,
  organizerName,
}: {
  active?: string;
  organizerName?: string;
}) {
  const pathname = usePathname() ?? '';
  const isOrganizerRoute = pathname.startsWith('/dashboard');

  const [collapsed, setCollapsed] = useState(false);
  const [name, setName] = useState(organizerName ?? '');
  const [loaded, setLoaded] = useState(false);

  const [role, setRole] = useState<'organizer' | 'attendee'>(
    isOrganizerRoute ? 'organizer' : 'attendee'
  );

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const { data } = await supabase.auth.getUser();

        if (!mounted) return;

        setLoaded(true);

        const user = data.user;

        if (!user) return;

        const meta = {
          ...(user.app_metadata ?? {}),
          ...(user.user_metadata ?? {}),
        } as Record<string, string>;

        if (!organizerName) {
          setName(
            meta.full_name ||
            meta.name ||
            user.email?.split('@')[0] ||
            ''
          );
        }

        if (isOrganizerRoute) {
          setRole('organizer');
        } else if (
          meta.role === 'organizer' ||
          meta.role === 'attendee'
        ) {
          setRole(meta.role);
        }
      } catch (error) {
        console.error('Sidebar user loading error:', error);

        if (mounted) {
          setLoaded(true);
        }
      }
    };

    load();

    window.addEventListener('gathr:profile-updated', load);

    return () => {
      mounted = false;
      window.removeEventListener('gathr:profile-updated', load);
    };
  }, [organizerName, isOrganizerRoute]);

  const items = role === 'organizer'
    ? ORGANIZER_NAV
    : ATTENDEE_NAV;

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
            : pathname.startsWith('/dashboard/rosters')
              ? 'rosters'
              : pathname === '/dashboard'
                ? 'overview'
                : pathname.startsWith('/events')
                  ? 'explore'
                  : pathname.startsWith('/rsvps')
                    ? 'rsvps'
                    : pathname.startsWith('/my-events')
                      ? 'my-events'
                      : '');

  const display = name || (loaded ? 'Guest' : '');
  const onProfile = pathname.startsWith('/profile');

  return (
    <aside
      className={`${
        collapsed ? 'w-[88px]' : 'w-[260px]'
      } sticky top-4 flex h-[calc(100vh-2rem)] shrink-0 select-none flex-col justify-between rounded-[2rem] bg-white p-4 text-night transition-[width]`}
    >
      <div>
        <Link
          href={role === 'organizer' ? '/dashboard' : '/events'}
          className={`mb-4 flex items-center gap-3 ${
            collapsed ? 'justify-center' : 'px-1'
          }`}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sun font-display text-lg font-extrabold">
            G
          </span>

          {!collapsed && (
            <span className="font-display text-3xl font-extrabold">
              Gathr
            </span>
          )}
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

        <div
          className={`mb-6 flex items-center gap-3 rounded-2xl p-2 ${
            collapsed ? 'justify-center' : ''
          } ${onProfile ? 'bg-sun' : ''}`}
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

        <nav className="flex flex-col gap-1.5">
          {items.map((item) => {
            const isActive = item.key === current;

            const base = `flex items-center gap-3 rounded-full py-3 text-sm font-medium ${
              collapsed ? 'justify-center px-0' : 'px-4'
            }`;

            return (
              <Link
                key={item.key}
                href={item.href}
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : undefined}
                className={`${base} ${
                  isActive
                    ? 'bg-night text-white'
                    : 'hover:bg-oat'
                }`}
              >
                {item.icon}
                {!collapsed && <span>{item.label}</span>}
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
            try {
              await supabase.auth.signOut();
            } catch (error) {
              console.error('Logout error:', error);
            }

            localStorage.removeItem('access_token');
            localStorage.removeItem('gathr_token');
            window.location.assign(new URL('/login', window.location.origin));
          }}
          aria-label="Log out"
          className={`flex items-center gap-3 rounded-full py-3 text-sm font-medium hover:bg-oat ${
            collapsed ? 'justify-center px-0' : 'px-4'
          }`}
        >
          {ICONS.logout}
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
}
