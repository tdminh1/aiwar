-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf.
-- Adds the article_reads table: which articles each member has read
-- (lib/article-reads.ts). Idempotent: safe to re-run.

create table if not exists public.article_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  article_id uuid not null references public.articles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

create index if not exists article_reads_article_id_idx on public.article_reads(article_id);

alter table public.article_reads enable row level security;
grant select, insert, update, delete on table public.article_reads to service_role;
