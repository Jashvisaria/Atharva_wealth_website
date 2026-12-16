-- Atharva Wealth blog storage. Run once in the Supabase SQL editor.
-- Access model: the website never talks to this table from the browser. All reads and writes go through
-- Vercel serverless routes (/api/blogs, /api/admin/*) using SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.
-- RLS is enabled with NO policies, so the public anon key cannot read or write anything here.
-- (This supersedes the unused 20240101_blogs.sql, which assumed Supabase Auth users.)

create extension if not exists pgcrypto;

create table if not exists public.blog_posts (
  id               uuid primary key default gen_random_uuid(),
  title            text        not null check (char_length(title) between 1 and 160),
  slug             text        not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category         text,
  summary          text,                      -- card text and default meta description
  meta_title       text,                      -- optional SEO title override
  meta_description text,                      -- optional SEO description override
  body             text        not null,      -- markdown-lite (see admin editor help)
  cover_image_url  text,
  cover_image_alt  text,
  author           text        not null default 'Atharva Wealth',
  status           text        not null default 'draft' check (status in ('draft', 'published')),
  reading_minutes  integer     not null default 1,
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists blog_posts_status_published_idx on public.blog_posts (status, published_at desc);
create index if not exists blog_posts_category_idx on public.blog_posts (category);

alter table public.blog_posts enable row level security;
-- Intentionally no policies: only the service role (server-side) can access rows.

-- Public bucket for cover images (uploads happen server-side through /api/admin/upload).
insert into storage.buckets (id, name, public)
values ('blog-images', 'blog-images', true)
on conflict (id) do nothing;
