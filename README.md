# AI War

A curated AI lab intelligence feed built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:20128` when running with:

```bash
npm run dev -- -p 20128
```

## Supabase Setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and either `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`.
4. Seed initial MVP data:

```bash
npm run seed:supabase
```

5. Crawl configured sources from the last two months:

```bash
npm run crawl:sources
```

Secrets are only read on the server. The client does not receive the Supabase service role key.

## Authentication

- `/` is the public landing page.
- `/login` handles email/password sign-in, account creation, confirmation resend, and password recovery.
- `/reset-password` lets a verified recovery session choose a new password.
- `/digest`, `/digest/*`, `/industries`, and `/industries/*` are public and listed in the sitemap.
- `/feed`, `/articles/*`, and `/topics/*` require a valid Supabase Auth session.
- Client-fetched API routes (`/api/articles`, `/api/digests*`) also return `401` without a valid session.

For email confirmation, add these Supabase Auth redirect URLs:

```text
http://localhost:3003/auth/callback
http://localhost:3003/auth/recovery
http://localhost:20128/auth/callback
http://localhost:20128/auth/recovery
https://www.aiwar.site/auth/callback
https://www.aiwar.site/auth/recovery
https://aiwar-six.vercel.app/auth/callback
https://aiwar-six.vercel.app/auth/recovery
```

## Scheduled Crawling

The app exposes a protected `/api/crawl` endpoint for scheduled crawlers.

Set `CRON_SECRET` in both `.env.local` and Vercel Production environment variables. The API route rejects requests without `Authorization: Bearer <CRON_SECRET>`.

The production project currently uses an external scheduler ([cron-job.org](https://console.cron-job.org/)) that calls `/api/crawl` every 30 minutes with the bearer token. Keep the scheduler and Vercel `CRON_SECRET` values identical.

Run the crawler manually with:

```bash
npm run crawl:sources
```

## AI Voices on X

The right rail's quote wall shows recent tweets crawled from a configured list of X (Twitter) handles — [`lib/x-quotes-config.ts`](./lib/x-quotes-config.ts), edit that list any time, no other code changes needed. It replaces the earlier reader-submitted quote wall (`reader_quotes` data is kept, just no longer read or written by the app).

Set `X_BEARER_TOKEN` (an X API v2 app-only bearer token) alongside `CRON_SECRET`. `GET /api/crawl-x-quotes` uses the same bearer-token contract as `/api/crawl`:

```bash
curl -X GET "https://your-deployment/api/crawl-x-quotes" \
  -H "Authorization: Bearer $CRON_SECRET"
```

Each run resolves the configured handles to X user IDs in one call, then fetches each handle's latest original tweets (retweets and replies excluded) and upserts them into `x_quotes` by `tweet_id` — safe to re-run, never duplicates. One handle failing (suspended, renamed, rate-limited) does not block the others.

`vercel.json` registers a daily Vercel Cron Job for this route (`0 7 * * *`, 07:00 UTC) — chosen to stay well within paid X API plans' rate limits. Adjust the schedule (`vercel crons add --path /api/crawl-x-quotes --schedule "..."`, or edit `vercel.json` and redeploy) if your plan allows more or needs less.

### Adding a tweet manually

`POST /api/crawl-x-quotes` (same bearer token) adds or refreshes one tweet by URL through X's free, unauthenticated oEmbed endpoint — no `X_BEARER_TOKEN` or API credits required, so it works even while the crawl above is rate-limited or out of credits. It also doubles as a way to pin a specific tweet the configured handle list wouldn't otherwise surface.

```bash
curl -X POST "https://your-deployment/api/crawl-x-quotes" \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://x.com/handle/status/1234567890"}'
```

Or locally, without needing the deployment or `CRON_SECRET` at all:

```bash
npm run add:x-quote -- https://x.com/handle/status/1234567890
```

### Adding a tweet from the UI (admin-only)

The quote wall itself also has an add form — a "+" button next to "AI Voices on X" — but it only renders, and `POST /api/x-quotes/manual` only accepts requests, for a signed-in user whose email is in `ADMIN_EMAILS` (comma-separated, see [`lib/admin.ts`](./lib/admin.ts)). Everyone else signed in can view the quote wall but not post to it. This is a separate, session-based check from the `CRON_SECRET` bearer-token routes above, which stay open to anyone holding that secret (operator/automation use, not tied to a specific account).

## Languages

The interface is in Vietnamese (default) or English, chosen with the VI / EN switch and kept in the `locale` cookie. Public pages have an address per language (`/digest` and `/en/digest`), linked to each other with `hreflang`; an English page is indexed once its text is translated. Pages behind the login keep one address and follow the cookie.

- Write both texts where they are used: `t("Đăng nhập", "Sign in")`, with `t` from `useLocale()` in client components or `translator(await getLocale())` on the server (see [`lib/i18n.ts`](./lib/i18n.ts)).
- Build links to public pages with `localePath`, `digestPath`, or `paperPath`, which add `/en`. Their English routes live in `app/en`.
- `/` redirects readers who chose English to `/en`. `/login` is cached, so it cannot read the cookie; a rewrite in `next.config.ts` serves `app/en/login` instead.
- Summaries are written in Vietnamese and translated into English, then saved in `summary_translations`. Articles and papers are translated when a member first opens them in English; weekly digests, two at a time after each `/api/crawl`. Run `supabase/20261227_summary_translations.sql` once before deploying; without it everything else works, but no English summary can be created.

## AI models

- **Weekly digest, in both languages:** Claude Sonnet 5 through the Anthropic SDK ([`lib/claude.ts`](./lib/claude.ts)). Needs `ANTHROPIC_API_KEY`.
- **Everything else** (articles, papers, industry cases, and their English versions): Gemma 4 on Cloudflare Workers AI ([`lib/workers-ai.ts`](./lib/workers-ai.ts)). Needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, from the Workers AI page of the Cloudflare dashboard under "Use REST API".

Workers AI is free up to 10,000 Neurons a day; on the free plan further requests fail until 00:00 UTC. To protect that allocation, articles and papers without a summary are tried at every crawl for two hours, then only between 00:00 and 01:00 UTC. The log shows the tokens of every request.

## Article summaries

Opening an article shows a Vietnamese summary. The first signed-in reader triggers `POST /api/articles/:id/summary`, which reads the original post, summarizes it, and stores it in `article_summaries`; later readers get the stored copy. After each `/api/crawl`, up to four of the newest unsummarized articles from the last seven days are also summarized automatically, so most new articles are ready before anyone opens them. Run `supabase/20261227_article_summaries.sql` once before deploying.

## Read articles

An article counts as read once it has been open for three seconds. The feed marks it and can show unread articles only; the article header can undo it. State is stored per member in `article_reads`. Run `supabase/20261227_article_reads.sql` once before deploying.

## Papers

`/papers` lists the top AI papers of the last eight weeks, ten per week, in the order picked by [DAIR.AI](https://github.com/dair-ai/AI-Papers-of-the-Week). That repository has no license, so only its paper links and ranking are used; titles, authors, and abstracts come from arXiv. Each paper gets a Vietnamese reading guide, saved in `paper_summaries`.

`/api/crawl` calls `/api/crawl-papers` after every crawl. It adds new papers and summarizes up to three papers of the newest week per run; older ones are summarized when first opened. Run `supabase/20261227_papers.sql` once before deploying.

Papers are also sorted into the ten topics of [DAIR.AI Academy](https://academy.dair.ai/papers) (`/papers?topic=agents`). The page shows them as a brain with a region per topic and a dot per paper ([`components/PaperBrain.tsx`](./components/PaperBrain.tsx)). Four times a day `/api/crawl-papers` reads the newest papers of every topic ([`lib/dair-academy.ts`](./lib/dair-academy.ts)): only which papers are listed and their topics are used, never the site's texts. A paper can have several topics, and most are in no weekly list; those have no `week_start` or `rank` and are summarized when first opened. Run `supabase/20261228_paper_topics.sql` once **before** deploying: without it, papers cannot be shown.

## AI by industry

`/industries` lists industries; each industry's page shows how companies in it use AI: the problem, the solution, and the result, with a link to the original. Cases come from [Enterprise AI Case Studies](https://case-studies.ai/) and [Google Cloud's list](https://cloud.google.com/transform/101-real-world-generative-ai-use-cases-from-industry-leaders), used with permission. Industries and kinds of use are defined in [`lib/industries.ts`](./lib/industries.ts). On `/industries` every industry is a building and every case a window ([`IndustryBuilding.tsx`](./components/IndustryBuilding.tsx)); choosing a use turns on the lights of its cases. A new industry needs a drawing there, or it gets a plain office.

`/api/crawl` calls `/api/crawl-industries` after every crawl. The first run lists up to twelve cases per industry from each source; the following ones summarize up to eleven cases each, in Vietnamese and English in one request. Later the lists are read once a day (20:00 UTC) and add about two cases a week per industry and source. The limits, which set the cost, are at the top of [`lib/industry-cases.ts`](./lib/industry-cases.ts). An industry appears once it has three cases. Run `supabase/20261228_industry_cases.sql` once; until then the page says that examples are on their way.

## Weekly AI Digest

`/api/digest/generate` summarizes everything crawled in the most recently completed ISO week (Mon-Sun, UTC) into one `weekly_digests` row, grouped by category. It is grounded strictly in that week's crawled articles — see [`docs/weekly-ai-digest-plan.md`](./docs/weekly-ai-digest-plan.md) for the full feature scope.

Set `ANTHROPIC_API_KEY` alongside `CRON_SECRET`. The route uses the same bearer-token contract as `/api/crawl`:

Each digest is shown as a newspaper front page on `/digest`. Its headline (in both languages) and lead article are written with the digest and stored in `weekly_digests.cover`; the nameplate takes the colour of the lab in the headline. Run `supabase/20261227_digest_covers.sql` once **before** deploying: without the column, new digests cannot be saved.

## Share images

The pictures chat apps show for a link are drawn in `components/og` from the latest issue and papers, and served by the `opengraph-image.tsx` files. Chat apps keep their own copy: to refresh one on Telegram, send the link to [@WebpageBot](https://t.me/WebpageBot).

```bash
curl -X POST "https://your-deployment/api/digest/generate" \
  -H "Authorization: Bearer $CRON_SECRET"
```

Unlike `/api/crawl` (which runs every 30 minutes, beyond what Vercel's Hobby-plan Cron allows, hence the external scheduler above), a weekly cadence fits Vercel's native Cron Jobs directly. `vercel.json` registers one:

```json
{
  "crons": [{ "path": "/api/digest/generate", "schedule": "0 6 * * 1" }]
}
```

This fires every Monday at 06:00 UTC — after `/api/crawl`'s external scheduler has had time to pick up that week's last articles. Vercel automatically sends `Authorization: Bearer $CRON_SECRET` for registered cron jobs, so no extra wiring is needed beyond the `CRON_SECRET` env var already set for `/api/crawl`. Manage it with `vercel crons ls` / `vercel crons add` / `vercel crons run <path>` (`vercel crons` is currently in beta), or edit `vercel.json` directly and redeploy.

To (re)generate a specific past week instead of the most recently completed one, pass `?week_start=YYYY-MM-DD` (any date in that ISO week); regenerating a week is idempotent — it upserts on `week_start` rather than duplicating.
