// API calls for the My Profile page (kept separate from lib/api.ts).
import { API, ApiError, getToken } from '@/lib/api';

export type Role = 'attendee' | 'organizer';

export type ProfileStats = {
  // attendee
  upcoming_rsvps?: number;
  past_attended?: number;
  // organizer
  total_events?: number;
  total_rsvps?: number;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  organization_name: string | null;
  role: Role | null;
  stats: ProfileStats;
};

async function call<T>(method: 'GET' | 'PATCH', path: string, payload?: unknown): Promise<T> {
  const token = getToken();
  if (!token) throw new ApiError(401, 'You are not logged in.');

  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.message ?? 'Request failed');
  return body.data as T;
}

export const fetchProfile = () => call<Profile>('GET', '/profile');

export const updateProfile = (payload: { full_name?: string; organization_name?: string | null }) =>
  call<{ full_name?: string; organization_name?: string | null }>('PATCH', '/profile', payload);

export const updateRole = (role: Role) => call<{ role: Role }>('PATCH', '/profile/role', { role });
