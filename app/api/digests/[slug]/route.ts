import { NextResponse } from "next/server";
import { getWeeklyDigestPageData } from "@/lib/digest";
import { toLocale } from "@/lib/i18n";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

// Backs the weekly journal side panel's detail view (components/DigestPanel.tsx).
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await getAuthenticatedUser())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { slug } = await params;
  const data = await getWeeklyDigestPageData(slug, toLocale(new URL(request.url).searchParams.get("lang")));
  if (!data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}
