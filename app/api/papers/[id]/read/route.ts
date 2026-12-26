import { NextResponse } from "next/server";
import { setArticleRead } from "@/lib/article-reads";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RouteParams = { params: Promise<{ id: string }> };

// Members can only change their own read state: the user id always comes from the session.
async function handle({ params }: RouteParams, read: boolean) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    await setArticleRead(user.id, id, read, "papers");
    return NextResponse.json({ read });
  } catch (error) {
    console.error("Could not save read state:", error);
    return NextResponse.json({ error: "Could not save read state" }, { status: 500 });
  }
}

export async function PUT(_request: Request, context: RouteParams) {
  return handle(context, true);
}

export async function DELETE(_request: Request, context: RouteParams) {
  return handle(context, false);
}
