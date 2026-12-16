-- Storage setup for blog cover images (bucket "blog-images"). Run in the Supabase SQL editor after 20260101_blog_posts.sql.
--
-- Why this exists: uploads happen server-side from /api/admin/upload. Storage evaluates RLS on storage.objects, and with
-- the new sb_secret_ keys it can treat the request as a non-service role, giving
-- "new row violates row-level security policy". This policy lets that INSERT through for the
-- blog-images bucket only, and only for image files. A legacy service_role JWT (SUPABASE_STORAGE_KEY) bypasses RLS and would not need it.
--
-- Security notes:
--  * Only INSERT is allowed. No select/update/delete policy, so nobody can list, overwrite or delete objects through the API.
--  * Reading works because the bucket is public (public URLs do not use RLS).
--  * The site never ships the project's anon/publishable key to browsers; uploads are only reachable through the
--    staff-authenticated /api/admin/upload route. If you ever expose the anon key, anyone holding it could upload images to this bucket,
--    which is why the bucket also enforces a 3 MB limit and image MIME types.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-images', 'blog-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "blog-images server insert" on storage.objects;
create policy "blog-images server insert"
  on storage.objects
  for insert
  to anon, authenticated, service_role
  with check (
    bucket_id = 'blog-images'
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );
