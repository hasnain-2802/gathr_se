alter table events add column if not exists image_url text;
notify pgrst, 'reload schema';

insert into storage.buckets (id, name, public)
values ('event-images', 'event-images', true)
on conflict (id) do nothing;

create policy "Anyone can view event images"
on storage.objects for select
using (bucket_id = 'event-images');

create policy "Logged-in users can upload event images"
on storage.objects for insert to authenticated
with check (bucket_id = 'event-images');
