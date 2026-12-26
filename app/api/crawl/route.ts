import { after, NextResponse } from "next/server";
import { summarizeNewArticles } from "@/lib/article-summary";
import { runCrawler } from "@/lib/crawler";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runCrawler();
    // Runs once the response is sent, so the external scheduler never waits on
    // the model and a summary failure cannot fail the crawl.
    after(async () => {
      try {
        console.log("Automatic summaries:", await summarizeNewArticles());
      } catch (error) {
        console.error("Automatic summaries failed:", error);
      }
    });
    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
