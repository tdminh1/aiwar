import { after, NextResponse } from "next/server";
import { importTopicPapers } from "@/lib/dair-academy";
import { summarizeNewPapers } from "@/lib/paper-summary";
import { importPapers } from "@/lib/papers";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by /api/crawl after every crawl; can also be called on its own.
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await importPapers();
    // The weekly list matters most, so trouble with the topics must not stop it.
    const topics = await importTopicPapers().catch((error) => {
      console.error("Paper topic import failed:", error);
      return null;
    });
    if (topics) console.log("Paper topics:", topics);
    after(async () => {
      try {
        console.log("Automatic paper summaries:", await summarizeNewPapers());
      } catch (error) {
        console.error("Automatic paper summaries failed:", error);
      }
    });
    return NextResponse.json({ ok: true, ...result, topics });
  } catch (error) {
    console.error("Paper import failed:", error);
    const message = error instanceof Error ? error.message : "Paper import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
