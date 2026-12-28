-- Access setup for public.blog_posts. Safe to re-run. Apply after 20260101_blog_posts.sql in the Supabase SQL editor.
--
-- Access model:
--   * Browsers never query this table. Reads and writes go through Vercel routes (/api/blogs, /api/blog-post,
--     /api/sitemap, /api/admin/*) using the server-side SUPABASE_SERVICE_ROLE_KEY.
--   * service_role bypasses RLS, so it needs table privileges but no policy.
--   * anon and authenticated get nothing: RLS is on with no policies, and their grants are revoked as a
--     second layer. Draft posts therefore cannot be read with the public key.
-- If browser-side reads are ever added, grant SELECT and add a policy limited to status = 'published'.

alter table public.blog_posts enable row level security;

revoke all on table public.blog_posts from anon, authenticated;
grant select, insert, update, delete on table public.blog_posts to service_role;

-- To check: the first query should return no rows, the second should show rowsecurity = true.
--   select * from pg_policies where schemaname = 'public' and tablename = 'blog_posts';
--   select rowsecurity from pg_tables where schemaname = 'public' and tablename = 'blog_posts';
