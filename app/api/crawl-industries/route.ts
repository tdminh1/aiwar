import { after, NextResponse } from "next/server";
import { importIndustryCases, summarizeIndustryCases } from "@/lib/industry-cases";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by /api/crawl after every crawl; can also be called on its own.
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const listing = await importIndustryCases();
    // Reading the lists can use up most of the time limit, so summaries wait for the next run.
    if (listing) return NextResponse.json({ ok: true, ...listing });

    after(async () => {
      try {
        console.log("Case study summaries:", await summarizeIndustryCases());
      } catch (error) {
        console.error("Case study summaries failed:", error);
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Case study import failed:", error);
    return NextResponse.json({ error: "Case study import failed" }, { status: 500 });
  }
}
