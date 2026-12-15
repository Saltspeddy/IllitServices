-- Device pictures: the engineer can attach pictures when registering a device.
-- Pictures are private: only the device's client and its engineer can see them.

alter table public.devices add column if not exists picture_paths text[] not null default '{}';

-- The page creates the device id itself (so the pictures can be uploaded into a folder named
-- after the device before it is saved), so engineers need permission to write these two columns.
grant insert (id, picture_paths) on public.devices to authenticated;

-- The Storage bucket: a private folder, at most 5 MB per picture, only JPG, PNG or WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('device-pictures', 'device-pictures', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Who may do what with the files. Each picture is stored as "<device id>/<random name>.jpg".

-- Engineers upload pictures (at the counter, while registering).
drop policy if exists "Engineers upload device pictures" on storage.objects;
create policy "Engineers upload device pictures" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'device-pictures' and public.is_engineer(auth.uid()));

-- Engineers can remove pictures again (used if saving the device fails after the upload).
drop policy if exists "Engineers remove device pictures" on storage.objects;
create policy "Engineers remove device pictures" on storage.objects
  for delete to authenticated
  using (bucket_id = 'device-pictures' and public.is_engineer(auth.uid()));

-- You can see a picture only if you can see its device. The devices table's own rules decide that:
-- a client sees their own devices, an engineer sees the devices assigned to them.
drop policy if exists "See pictures of my devices" on storage.objects;
create policy "See pictures of my devices" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'device-pictures'
    and exists (
      select 1 from public.devices d
      where d.id::text = (storage.foldername(objects.name))[1]
    )
  );
