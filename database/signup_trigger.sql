create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_name text := btrim(coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  v_role text := coalesce(new.raw_app_meta_data ->> 'role', new.raw_user_meta_data ->> 'role');
begin
  if v_name = '' then
    raise exception 'full_name is required';
  end if;
  if v_role is null or v_role not in ('attendee', 'organizer') then
    raise exception 'role must be attendee or organizer';
  end if;

  insert into public.profiles (id, full_name, email, role, organization_name)
  values (
    new.id,
    v_name,
    new.email,
    v_role,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'organization_name', '')), '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "Users can read own profile" on public.profiles;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);
