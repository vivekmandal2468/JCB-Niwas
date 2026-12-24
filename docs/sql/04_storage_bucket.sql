-- JCB Niwas — Stage 4: Ticket Photos Storage Bucket & RLS Policies
-- Run this once in your Supabase Dashboard -> SQL Editor (after 03_feed_tickets.sql).

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'ticket-photos',
  'ticket-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view ticket photos" on storage.objects;
create policy "Anyone can view ticket photos"
  on storage.objects
  for select
  using (bucket_id = 'ticket-photos');

drop policy if exists "Users can upload ticket photos to own folder" on storage.objects;
create policy "Users can upload ticket photos to own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'ticket-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users or super admins can delete ticket photos" on storage.objects;
create policy "Users or super admins can delete ticket photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'ticket-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_super_admin()
    )
  );
