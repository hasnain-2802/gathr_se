-- =====================================================================
-- GTR-33  One-click RSVP (seat reserved immediately)
-- GTR-35  Block duplicate RSVPs to the same event
-- GTR-38  RSVP count stays accurate on RSVP and cancel
--
-- Run ONCE in: Supabase -> SQL Editor (after database/schema.sql).
-- Safe to re-run (uses "create or replace").
--
-- Nothing in schema.sql changes. It already has:
--   rsvps.status ('confirmed' | 'cancelled')   -> cancel keeps the row
--   unique (event_id, attendee_id)             -> GTR-35 safety net
-- The "RSVP count" is the number of CONFIRMED rsvps for the event, the
-- same definition the organizer dashboard and edit page already use.
-- Because it is counted from the rows (not stored separately), it can
-- never drift out of sync.
--
-- Each function locks the event row while it works, so two people
-- clicking RSVP on the last seat at the same moment cannot both get it.
-- =====================================================================

create or replace function public.rsvp_to_event(p_event_id uuid, p_attendee_id uuid)
returns table (result_code text, confirmed_count integer, event_capacity integer)
language plpgsql
set search_path = public
as $$
declare
  ev       public.events%rowtype;
  existing public.rsvps%rowtype;
  cnt      integer;
begin
  -- Lock the event row: RSVPs for the same event now go one at a time
  select * into ev from public.events where id = p_event_id for update;
  if not found then
    return query select 'event_not_found'::text, 0, 0;
    return;
  end if;

  select count(*)::integer into cnt
    from public.rsvps
   where event_id = p_event_id and status = 'confirmed';

  -- Cancelled or already-started events are closed
  if ev.status <> 'active' or ev.start_time <= now() then
    return query select 'event_closed'::text, cnt, ev.capacity;
    return;
  end if;

  select * into existing
    from public.rsvps
   where event_id = p_event_id and attendee_id = p_attendee_id;

  -- GTR-35: already registered
  if found and existing.status = 'confirmed' then
    return query select 'already_rsvped'::text, cnt, ev.capacity;
    return;
  end if;

  -- No seats left
  if cnt >= ev.capacity then
    return query select 'event_full'::text, cnt, ev.capacity;
    return;
  end if;

  -- GTR-33: reserve the seat (re-activate the row if they cancelled before)
  if found then
    update public.rsvps set status = 'confirmed' where id = existing.id;
  else
    insert into public.rsvps (event_id, attendee_id, status)
    values (p_event_id, p_attendee_id, 'confirmed');
  end if;

  return query select 'ok'::text, cnt + 1, ev.capacity;
end;
$$;

create or replace function public.cancel_rsvp(p_event_id uuid, p_attendee_id uuid)
returns table (result_code text, confirmed_count integer, event_capacity integer)
language plpgsql
set search_path = public
as $$
declare
  ev  public.events%rowtype;
  cnt integer;
  n   integer;
begin
  select * into ev from public.events where id = p_event_id for update;
  if not found then
    return query select 'event_not_found'::text, 0, 0;
    return;
  end if;

  -- GTR-38: free the seat (the row is kept, marked cancelled)
  update public.rsvps
     set status = 'cancelled'
   where event_id = p_event_id
     and attendee_id = p_attendee_id
     and status = 'confirmed';
  get diagnostics n = row_count;

  select count(*)::integer into cnt
    from public.rsvps
   where event_id = p_event_id and status = 'confirmed';

  if n = 0 then
    return query select 'not_rsvped'::text, cnt, ev.capacity;
  else
    return query select 'ok'::text, cnt, ev.capacity;
  end if;
end;
$$;

-- Only the backend (service role) may call these. Without this, anyone with
-- the public anon key could RSVP on behalf of any user.
revoke all on function public.rsvp_to_event(uuid, uuid) from public, anon, authenticated;
revoke all on function public.cancel_rsvp(uuid, uuid)   from public, anon, authenticated;
grant execute on function public.rsvp_to_event(uuid, uuid) to service_role;
grant execute on function public.cancel_rsvp(uuid, uuid)   to service_role;
