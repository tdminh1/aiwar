import type { Metadata } from "next";
import Link from "next/link";
import { getWeeklyDigestList } from "@/lib/digest";
import { formatDigestWeekVi } from "@/lib/digest-format";
import { digestPath } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, DEFAULT_OG_IMAGE, SITE_NAME } from "@/lib/seo";

export const revalidate = 300;

const title = "Tin AI hằng tuần: OpenAI, Anthropic, Google DeepMind";
const description =
  "Tóm tắt tin AI mỗi tuần bằng tiếng Việt: mô hình mới, nghiên cứu, sản phẩm và an toàn AI từ OpenAI, Anthropic và Google DeepMind, kèm link bài gốc.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/digest" },
  openGraph: {
    type: "website",
    url: absoluteUrl("/digest"),
    siteName: SITE_NAME,
    locale: "vi_VN",
    title,
    description,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
  twitter: { card: "summary_large_image", title, description, images: [absoluteUrl(DEFAULT_OG_IMAGE)] },
};

export default async function DigestListPage() {
  const digests = (await getWeeklyDigestList()).filter((digest) => digest.status === "success");
  const jsonLd = breadcrumbJsonLd([
    { name: SITE_NAME, path: "/" },
    { name: "Tin AI hằng tuần", path: "/digest" },
  ]);

  return (
    <main className="detail-shell" lang="vi">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav className="detail-nav" aria-label="Breadcrumb">
        <Link href="/">AI War</Link>
        <span>/</span>
        <span>Tin AI hằng tuần</span>
      </nav>

      <div className="story-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>AI tóm tắt từ các bài đăng chính thức</span>
          </div>
          <h1>Tin AI hằng tuần</h1>
          <p className="story-dek">
            Mỗi tuần một bản tóm tắt những gì OpenAI, Anthropic và Google DeepMind công bố, chia theo chủ đề và kèm link
            tới bài gốc.
          </p>
        </header>

        {digests.length === 0 ? (
          <section className="story-section">
            <h2>Chưa có bản tin nào</h2>
            <p>Bản tin mới được đăng vào mỗi thứ Hai.</p>
          </section>
        ) : (
          <section className="digest-list">
            {digests.map((digest) => (
              <Link key={digest.id} className="digest-list-item" href={digestPath(digest)}>
                <div className="digest-list-item-head">
                  <h2>Tuần {formatDigestWeekVi(digest.week_start, digest.week_end)}</h2>
                </div>
                <p>{digest.overall_summary}</p>
                <span className="digest-list-item-meta">{digest.articles_considered} bài viết</span>
              </Link>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
