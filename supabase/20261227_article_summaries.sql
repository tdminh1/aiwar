-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf.
-- Adds the article_summaries table: one Vietnamese summary per article,
-- generated the first time a signed-in reader opens it (lib/article-summary.ts).
-- Idempotent: safe to re-run.

create table if not exists public.article_summaries (
  article_id uuid primary key references public.articles(id) on delete cascade,
  summary text not null,
  key_points jsonb not null default '[]'::jsonb,
  basis text not null check (basis in ('full', 'excerpt')),
  model text,
  generated_at timestamptz not null default now()
);

alter table public.article_summaries enable row level security;
grant select, insert, update, delete on table public.article_summaries to service_role;
