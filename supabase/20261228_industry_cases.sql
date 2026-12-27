-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf.
-- Adds the industry_cases table: AI case studies shown on /industries
-- (lib/industry-cases.ts). Creates a new table only. Idempotent: safe to re-run.

create table if not exists public.industry_cases (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('case-studies-ai', 'google-cloud')),
  -- What identifies a case in its source, so it is only added once.
  source_key text not null unique,
  url text not null,
  industry text not null,
  -- Place in the source's own list; earlier cases are summarized first.
  position integer not null,
  company text not null,
  source_title text,
  -- Google Cloud's description. Case studies are read from their page instead.
  source_text text,
  published_at timestamptz,
  -- Filled in by the summary. "content" holds the text in both languages.
  purpose text,
  result_basis text,
  reported_by text,
  content jsonb,
  model text,
  attempted_at timestamptz,
  summarized_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists industry_cases_industry_idx on public.industry_cases(industry, published_at desc);

alter table public.industry_cases enable row level security;
grant select, insert, update, delete on table public.industry_cases to service_role;
