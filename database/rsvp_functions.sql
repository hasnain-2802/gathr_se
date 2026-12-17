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
  select * into ev from public.events where id = p_event_id for update;
  if not found then
    return query select 'event_not_found'::text, 0, 0;
    return;
  end if;

  select count(*)::integer into cnt
    from public.rsvps
   where event_id = p_event_id and status = 'confirmed';

  if ev.status <> 'active' or ev.start_time <= now() then
    return query select 'event_closed'::text, cnt, ev.capacity;
    return;
  end if;

  select * into existing
    from public.rsvps
   where event_id = p_event_id and attendee_id = p_attendee_id;

  if found and existing.status = 'confirmed' then
    return query select 'already_rsvped'::text, cnt, ev.capacity;
    return;
  end if;

  if cnt >= ev.capacity then
    return query select 'event_full'::text, cnt, ev.capacity;
    return;
  end if;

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

revoke all on function public.rsvp_to_event(uuid, uuid) from public, anon, authenticated;
revoke all on function public.cancel_rsvp(uuid, uuid)   from public, anon, authenticated;
grant execute on function public.rsvp_to_event(uuid, uuid) to service_role;
grant execute on function public.cancel_rsvp(uuid, uuid)   to service_role;
