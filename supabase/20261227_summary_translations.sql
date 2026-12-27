-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf.
-- Adds the summary_translations table: English versions of the Vietnamese
-- article, paper, and weekly digest summaries (lib/translations.ts).
-- Creates a new table only. Idempotent: safe to re-run.

create table if not exists public.summary_translations (
  kind text not null check (kind in ('article', 'paper', 'digest')),
  source_id uuid not null,
  content jsonb not null,
  -- generated_at of the Vietnamese summary; a newer one makes this row outdated.
  source_generated_at timestamptz not null,
  model text,
  created_at timestamptz not null default now(),
  primary key (kind, source_id)
);

alter table public.summary_translations enable row level security;
grant select, insert, update, delete on table public.summary_translations to service_role;
