import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDigestNeighbors, getWeeklyDigestPageData } from "@/lib/digest";
import { DIGEST_CATEGORY_NAMES, formatDigestWeekVi } from "@/lib/digest-format";
import { digestPath, digestUrl } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, compactText, organizationJsonLd, SITE_NAME } from "@/lib/seo";
import type { WeeklyDigest, WeeklyDigestDetail } from "@/lib/types";

type DigestPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 300;

// Pages are rendered on their first visit, then kept and refreshed.
export function generateStaticParams() {
  return [];
}

const weekTitle = (digest: WeeklyDigest) => `Tin AI tuần ${formatDigestWeekVi(digest.week_start, digest.week_end)}`;

function pageTitle({ digest, sourceStats }: WeeklyDigestDetail) {
  const sources = sourceStats.map(({ source }) => source.name).join(", ");
  return sources ? `${weekTitle(digest)}: ${sources}` : weekTitle(digest);
}

const pageDescription = (digest: WeeklyDigest) =>
  compactText(digest.overall_summary || "Tóm tắt tin AI trong tuần từ OpenAI, Anthropic và Google DeepMind.", 160);

export async function generateMetadata({ params }: DigestPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getWeeklyDigestPageData(slug);
  if (!data) return {};

  const { digest } = data;
  const title = pageTitle(data);
  const description = pageDescription(digest);

  return {
    title,
    description,
    ...(digest.status === "success" ? {} : { robots: { index: false, follow: false } }),
    alternates: { canonical: digestPath(digest) },
    openGraph: {
      type: "article",
      url: digestUrl(digest),
      siteName: SITE_NAME,
      locale: "vi_VN",
      title,
      description,
      publishedTime: digest.created_at,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function DigestPage({ params }: DigestPageProps) {
  const { slug } = await params;
  const [data, { newer, older }] = await Promise.all([getWeeklyDigestPageData(slug), getDigestNeighbors(slug)]);
  if (!data) notFound();

  const { digest, sourceStats, categories } = data;
  const jsonLd = [
    organizationJsonLd(),
    breadcrumbJsonLd([
      { name: SITE_NAME, path: "/" },
      { name: "Tin AI hằng tuần", path: "/digest" },
      { name: weekTitle(digest), path: digestPath(digest) },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: pageTitle(data),
      description: pageDescription(digest),
      image: [absoluteUrl(`${digestPath(digest)}/opengraph-image`)],
      inLanguage: "vi",
      datePublished: digest.created_at,
      dateModified: digest.generated_at > digest.created_at ? digest.generated_at : digest.created_at,
      mainEntityOfPage: digestUrl(digest),
      author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
      publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    },
  ];

  return (
    <main className="detail-shell" lang="vi">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav className="detail-nav" aria-label="Breadcrumb">
        <Link href="/">AI War</Link>
        <span>/</span>
        <Link href="/digest">Tin AI hằng tuần</Link>
      </nav>

      <article className="story-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>{digest.articles_considered} bài viết</span>
            <span className="dot-sep">·</span>
            <time dateTime={digest.generated_at}>Cập nhật {formatDate(digest.generated_at)}</time>
          </div>
          <h1>{weekTitle(digest)}</h1>
          {digest.status === "failed" ? (
            <p className="story-dek digest-error-dek">
              Bản tin tuần này chưa sẵn sàng.
            </p>
          ) : (
            <p className="story-dek">{digest.overall_summary}</p>
          )}
          <p className="digest-disclaimer">
            AI tóm tắt từ các bài đăng trong tuần. Hãy đối chiếu với bài gốc khi cần độ chính xác.
          </p>
        </header>

        {sourceStats.length ? (
          <div className="digest-stats">
            {sourceStats.map(({ source, count }) => (
              <span key={source.id} className="src-chip digest-stat-chip">
                <span className={`source-dot ${source.id}`} />
                {source.name}
                <span className="digest-stat-count">{count}</span>
              </span>
            ))}
          </div>
        ) : null}

        {categories.map((category) => (
          <section key={category.category} className="story-section">
            <h2>{DIGEST_CATEGORY_NAMES[category.category]}</h2>
            <p>{category.summary}</p>
            <div className="related-list">
              {category.articles.map((article) => (
                // Public page: link to the original post, since /articles/* needs an account.
                <a key={article.id} className="related-item" href={article.url} target="_blank" rel="noopener noreferrer">
                  <span>{article.source_domain || article.author || "AI source"}</span>
                  <strong lang="en">{article.title}</strong>
                </a>
              ))}
            </div>
          </section>
        ))}

        {newer || older ? (
          <nav className="digest-pager" aria-label="Các tuần khác">
            {older ? (
              <Link href={digestPath(older)}>
                <span>Tuần trước</span>
                <strong>{formatDigestWeekVi(older.week_start, older.week_end)}</strong>
              </Link>
            ) : null}
            {newer ? (
              <Link href={digestPath(newer)} className="is-newer">
                <span>Tuần sau</span>
                <strong>{formatDigestWeekVi(newer.week_start, newer.week_end)}</strong>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </article>
    </main>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(value));
}
