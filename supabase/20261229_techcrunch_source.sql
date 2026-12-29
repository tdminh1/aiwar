-- Adds TechCrunch's news about OpenAI as a feed source. Run after deploying the
-- crawler change; the next crawl then imports its recent articles.
insert into sources (id, name, domain, color, logo_path, feed_url, is_active)
values ('techcrunch', 'TechCrunch', 'techcrunch.com', 'green', '/assets/techcrunch-logo.svg', 'https://techcrunch.com/tag/openai/feed/', true)
on conflict (id) do nothing;
