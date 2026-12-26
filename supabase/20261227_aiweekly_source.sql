-- Adds the AI Weekly newsletter as a feed source. Run after deploying the
-- crawler change; the next crawl then imports its recent issues.
insert into sources (id, name, domain, color, logo_path, feed_url, is_active)
values ('aiweekly', 'AI Weekly', 'aiweekly.co', 'navy', '/assets/aiweekly-logo.svg', 'https://aiweekly.co/feed', true)
on conflict (id) do nothing;
