import { NextResponse } from "next/server";
import { getOrCreateArticleSummary, getOrCreateEnglishArticleSummary, NotEnoughContentError } from "@/lib/article-summary";
import { toLocale } from "@/lib/i18n";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Backs components/ArticleSummary.tsx. POST because the first call for an
// article generates and stores its summary.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAuthenticatedUser())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const locale = toLocale(new URL(request.url).searchParams.get("lang"));

  try {
    const summary = await (locale === "en" ? getOrCreateEnglishArticleSummary(id) : getOrCreateArticleSummary(id));
    if (!summary) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ summary });
  } catch (error) {
    if (error instanceof NotEnoughContentError) {
      return NextResponse.json({ error: "Not enough content" }, { status: 422 });
    }
    console.error("Article summary failed:", error);
    return NextResponse.json({ error: "Could not summarize this article" }, { status: 502 });
  }
}
