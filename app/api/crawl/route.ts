import { after, NextResponse } from "next/server";
import { summarizeNewArticles } from "@/lib/article-summary";
import { runCrawler } from "@/lib/crawler";
import { translateNewDigests } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
}

// Papers and case studies follow the same schedule but run as their own requests,
// so reading and summarizing them gets a separate time limit.
async function startCrawl(request: Request, path: "/api/crawl-papers" | "/api/crawl-industries") {
  try {
    const response = await fetch(new URL(path, request.url), {
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) console.error(`${path} returned ${response.status}`);
  } catch (error) {
    console.error(`${path} did not start:`, error);
  }
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runCrawler();
    after(() => startCrawl(request, "/api/crawl-papers"));
    after(() => startCrawl(request, "/api/crawl-industries"));
    // Runs once the response is sent, so the external scheduler never waits on
    // the model and a summary failure cannot fail the crawl.
    after(async () => {
      try {
        console.log("Automatic summaries:", await summarizeNewArticles());
      } catch (error) {
        console.error("Automatic summaries failed:", error);
      }
    });
    after(async () => {
      try {
        console.log("Digest translations:", await translateNewDigests());
      } catch (error) {
        console.error("Digest translations failed:", error);
      }
    });
    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
