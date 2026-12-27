import type { Metadata } from "next";
import { PapersClient } from "@/components/PapersClient";
import { getReadArticleIds } from "@/lib/article-reads";
import { getPapers } from "@/lib/papers";
import { absoluteUrl, DEFAULT_OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

export const dynamic = "force-dynamic";

const title = "Paper AI nổi bật mỗi tuần, tóm tắt tiếng Việt";
const description =
  "Mười paper AI đáng đọc mỗi tuần, giải thích dễ hiểu bằng tiếng Việt: vấn đề, cách làm, kết quả chính và hạn chế, kèm link paper gốc.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/papers" },
  openGraph: {
    type: "website",
    url: absoluteUrl("/papers"),
    siteName: SITE_NAME,
    locale: "vi_VN",
    title,
    description,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
  twitter: { card: "summary_large_image", title, description, images: [absoluteUrl(DEFAULT_OG_IMAGE)] },
};

export default async function PapersPage() {
  const user = await getAuthenticatedUser();
  const [{ papers, failed }, readIds] = await Promise.all([
    getPapers(),
    user ? getReadArticleIds(user.id, "papers") : [],
  ]);

  return (
    <main className="feed-app">
      <PapersClient papers={papers} failed={failed} initialReadIds={readIds} email={user ? user.email || "Member" : null} />
    </main>
  );
}
