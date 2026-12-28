-- Run once in Supabase SQL Editor for project wrrgaahfidrlszgvmegf, BEFORE deploying.
-- Sorts papers by topic and makes room for papers that are in no weekly list
-- (lib/dair-academy.ts). Changes no existing row. Idempotent: safe to re-run.

alter table public.papers add column if not exists topics text[] not null default '{}';

-- Only papers from the weekly list have a week and a rank.
alter table public.papers alter column week_start drop not null;
alter table public.papers alter column week_end drop not null;
alter table public.papers alter column rank drop not null;

create index if not exists papers_topics_idx on public.papers using gin (topics);
create index if not exists papers_published_at_idx on public.papers (published_at desc nulls last);

create or replace view public.paper_topic_counts with (security_invoker = true) as
  select topic, count(*)::integer as papers
  from public.papers, unnest(topics) as topic
  group by topic;

revoke all on public.paper_topic_counts from anon, authenticated;
grant select on public.paper_topic_counts to service_role;

notify pgrst, 'reload schema';
