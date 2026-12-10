import type { OrganizerEventsResponse, OrganizerEvent } from '@/types/event';

// Re-export types so consumers can import from '@/lib/api' directly
export type { OrganizerEvent, OrganizerEventsResponse };

export const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1';
const API_URL = API;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// The login page or dev scripts can store under either key
export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('access_token') || localStorage.getItem('gathr_token');
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  if (!token) throw new ApiError(401, 'You are not logged in.');
  return { Authorization: `Bearer ${token}` };
}

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: authHeaders(),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.message ?? 'Request failed');
  return body.data as T;
}

async function apiPut<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'PUT',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.message ?? 'Request failed');
  return body.data as T;
}

// ---------- Organizer dashboard (GTR-41, GTR-42) ----------

export function fetchOrganizerEvents(status?: 'upcoming' | 'past') {
  const qs = status ? `?status=${status}` : '';
  return apiGet<OrganizerEventsResponse>(`/organizer/events${qs}`);
}

// ---------- Edit event (GTR-23, GTR-24) ----------

export function fetchEvent(id: string) {
  return apiGet<OrganizerEvent>(`/events/${id}`);
}

export interface UpdateEventPayload {
  title?: string;
  description?: string;
  start_time?: string;
  end_time?: string;
  venue?: string;
  location?: string;
  capacity?: number;
  category?: string;
}

export function updateEvent(id: string, payload: UpdateEventPayload) {
  return apiPut<OrganizerEvent>(`/events/${id}`, payload);
}

// ---------- RSVP (GTR-33, GTR-35, GTR-38) ----------

export interface RsvpSummary {
  event_id: string;
  rsvp_count: number; // confirmed RSVPs
  capacity: number;
  spots_left: number;
  has_rsvped: boolean; // is the logged-in attendee registered?
}

async function apiSend<T>(method: 'POST' | 'DELETE', path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { method, headers: authHeaders() });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.message ?? 'Request failed');
  return body.data as T;
}

export function fetchRsvpStatus(eventId: string) {
  return apiGet<RsvpSummary>(`/events/${eventId}/rsvp`);
}

// GTR-33: one click. GTR-35: the server answers 409 if already RSVPed.
export function rsvpToEvent(eventId: string) {
  return apiSend<RsvpSummary>('POST', `/events/${eventId}/rsvp`);
}

// GTR-38: cancel; the returned summary has the updated count.
export function cancelRsvp(eventId: string) {
  return apiSend<RsvpSummary>('DELETE', `/events/${eventId}/rsvp`);
}

// My RSVPs page: every event the logged-in attendee has registered for
export interface MyRsvp {
  rsvp_id: string;
  event: {
    id: string;
    title: string;
    description: string;
    start_time: string;
    end_time: string;
    venue: string;
    location: string;
    category: string;
    image_url?: string | null;
    status: 'active' | 'cancelled';
    capacity: number;
  };
}

export function fetchMyRsvps() {
  return apiGet<MyRsvp[]>('/events/rsvps/mine');
}

// ---------- Attendee roster (GTR-44) ----------

export interface Attendee {
  rsvp_id: string;
  attendee_id: string;
  full_name: string;
  email: string;
  rsvp_date: string; // when they registered
  status: 'confirmed';
}

export interface AttendeeList {
  event: {
    id: string;
    title: string;
    start_time: string;
    end_time: string;
    venue: string;
    location: string;
    capacity: number;
    status: 'active' | 'cancelled';
  };
  rsvp_count: number;
  attendees: Attendee[];
}

export function fetchEventAttendees(eventId: string) {
  return apiGet<AttendeeList>(`/events/${eventId}/attendees`);
}

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api/v1')
  .replace(/\/+$/, '')
  .replace(/\/api(\/v1)?$/, '');

async function apiPatch<T>(path: string, payload?: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}/api/v1${path}`, {
    method: 'PATCH',
    headers: {
      ...authHeaders(),
      ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.message ?? 'Request failed');
  return (body?.data ?? body) as T;
}

// ---------- Cancel event (GTR-25) ----------

export function cancelEvent(id: string) {
  return apiPatch<OrganizerEvent>(`/events/${id}/cancel`);
}