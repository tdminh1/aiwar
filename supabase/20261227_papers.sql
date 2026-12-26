-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf.
-- Adds the Papers section (lib/papers.ts): weekly papers, their Vietnamese
-- summaries, and which papers each member has read. Creates new tables only.
-- Idempotent: safe to re-run.

create table if not exists public.papers (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  arxiv_id text,
  title text not null,
  authors jsonb not null default '[]'::jsonb,
  abstract text,
  pdf_url text,
  week_start date not null,
  week_end date not null,
  rank integer not null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists papers_week_rank_idx on public.papers(week_start desc, rank);

create table if not exists public.paper_summaries (
  paper_id uuid primary key references public.papers(id) on delete cascade,
  headline text not null,
  problem text not null,
  approach text not null,
  results jsonb not null default '[]'::jsonb,
  limitations text not null,
  significance text not null,
  basis text not null check (basis in ('full', 'abstract')),
  model text,
  generated_at timestamptz not null default now()
);

create table if not exists public.paper_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  paper_id uuid not null references public.papers(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, paper_id)
);

create index if not exists paper_reads_paper_id_idx on public.paper_reads(paper_id);

alter table public.papers enable row level security;
alter table public.paper_summaries enable row level security;
alter table public.paper_reads enable row level security;
grant select, insert, update, delete on table public.papers to service_role;
grant select, insert, update, delete on table public.paper_summaries to service_role;
grant select, insert, update, delete on table public.paper_reads to service_role;
