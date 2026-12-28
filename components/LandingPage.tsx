import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AuthErrorRedirect } from "@/components/AuthErrorRedirect";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Grid } from "@/components/canvasui/Grid/Grid";
import { PaperCard } from "@/components/PaperCard";
import type { LabPost } from "@/lib/articles";
import { formatWeekRange } from "@/lib/digest-format";
import { formatDate, type Locale, localePath, translator } from "@/lib/i18n";
import { DAIR_LIST_URL } from "@/lib/paper-format";
import { articlePath, digestPath } from "@/lib/routing";
import { compactText, SITE_TAGLINE } from "@/lib/seo";
import type { PaperListItem, WeeklyDigest } from "@/lib/types";

const LABS: Record<string, { name: string; logo: string }> = {
  openai: { name: "OpenAI", logo: "/assets/openai-logo.webp" },
  anthropic: { name: "Anthropic", logo: "/assets/anthropic-logo.png" },
  deepmind: { name: "Google DeepMind", logo: "/assets/deepmind-logo.webp" },
};

const MEMBER_FEATURES: Record<Locale, Array<{ title: string; text: string }>> = {
  vi: [
    {
      title: "Tóm tắt tiếng Việt cho từng bài",
      text: "Mở một bài là có phần tóm tắt và các điểm chính, kèm link để đọc bản gốc.",
    },
    {
      title: "Lọc đúng thứ bạn quan tâm",
      text: "Tìm theo từ khóa, nguồn, chủ đề hoặc thời gian: mô hình mới, nghiên cứu, sản phẩm, an toàn AI, chính sách.",
    },
    {
      title: "Biết mình đã đọc đến đâu",
      text: "Bài và paper đã đọc được đánh dấu. Bật chế độ chưa đọc để chỉ thấy phần còn lại.",
    },
    {
      title: "Xem người trong ngành nói gì",
      text: "Những phát biểu đáng chú ý về AI trên X, đặt ngay cạnh dòng tin.",
    },
  ],
  en: [
    {
      title: "A summary of every article",
      text: "Open an article to see its summary and key points, with a link to the original.",
    },
    {
      title: "Filter for what you care about",
      text: "Search by keyword, source, topic, or date: new models, research, products, AI safety, policy.",
    },
    {
      title: "Know where you left off",
      text: "Articles and papers you have read are marked. Show only unread ones to see what is left.",
    },
    {
      title: "See what people in AI are saying",
      text: "Notable posts about AI on X, right next to the feed.",
    },
  ],
};

const QUESTIONS: Record<Locale, Array<{ question: string; answer: string }>> = {
  vi: [
    {
      question: "AI War là gì?",
      answer:
        "AI War là trang tổng hợp tin AI cho người đọc tiếng Việt. Trang theo dõi bài đăng của OpenAI, Anthropic và Google DeepMind, giới thiệu paper AI nổi bật mỗi tuần theo danh sách của DAIR.AI, rồi tóm tắt lại bằng tiếng Việt.",
    },
    {
      question: "Có cần tài khoản không?",
      answer:
        "Bạn đọc paper và bản tin tuần mà không cần đăng nhập. Dòng tin đầy đủ, tóm tắt từng bài và đánh dấu đã đọc cần một tài khoản miễn phí.",
    },
    {
      question: "Ai viết các bản tóm tắt?",
      answer:
        "AI viết tóm tắt từ nội dung bài gốc: Claude của Anthropic viết bản tin tuần, còn Gemma, mô hình mở của Google, viết các phần khác. Một số bài cũ cũng do Claude viết. AI vẫn có thể sai, nên bài nào cũng có link nguồn để bạn đối chiếu.",
    },
    {
      question: "Bao lâu có nội dung mới?",
      answer:
        "Dòng tin được cập nhật nhiều lần mỗi ngày. Bản tin tuần đăng vào thứ Hai, còn danh sách paper có thêm mười paper mỗi tuần.",
    },
  ],
  en: [
    {
      question: "What is AI War?",
      answer:
        "AI War collects AI news in one place. It follows posts from OpenAI, Anthropic, and Google DeepMind, features the top AI papers of each week from DAIR.AI's list, and summarizes them in Vietnamese and English.",
    },
    {
      question: "Do I need an account?",
      answer:
        "You can read papers and weekly digests without signing in. The full feed, article summaries, and reading progress need a free account.",
    },
    {
      question: "Who writes the summaries?",
      answer:
        "Claude, Anthropic's AI model, writes them in Vietnamese from the original text and translates them into English. AI can be wrong, so every summary links to its source for you to check.",
    },
    {
      question: "How often is there something new?",
      answer:
        "The feed is updated many times a day. The weekly digest comes out on Monday, and ten papers are added every week.",
    },
  ],
};

type LandingPageProps = {
  posts: LabPost[];
  papers: PaperListItem[];
  /** Newest first. */
  digests: WeeklyDigest[];
  locale: Locale;
};

export function LandingPage({ posts, papers, digests, locale }: LandingPageProps) {
  const t = translator(locale);
  const [latest, ...older] = digests;

  return (
    <div className="public-landing" lang={locale}>
      <AuthErrorRedirect />
      <header className="landing-nav">
        <Link className="landing-brand" href={localePath("/", locale)} aria-label={t("AI War, trang chủ", "AI War, home")}>
          <img src="/assets/aiwar-logo-mark.png" alt="AI War" width={154} height={44} />
        </Link>
        <nav className="landing-links" aria-label={t("Điều hướng chính", "Main navigation")}>
          <Link href={localePath("/papers", locale)}>{t("Paper AI", "AI papers")}</Link>
          <Link href={localePath("/digest", locale)}>{t("Bản tin tuần", "Weekly digest")}</Link>
          <Link href={localePath("/industries", locale)}>{t("AI theo ngành", "By industry")}</Link>
          <a href="#dong-tin">{t("Dòng tin", "Feed")}</a>
          <a href="#hoi-dap">{t("Hỏi đáp", "FAQ")}</a>
        </nav>
        <div className="landing-actions">
          <LanguageSwitch />
          <Link className="landing-signin" href="/login">{t("Đăng nhập", "Sign in")}</Link>
        </div>
      </header>

      <main>
        <Grid
          className="landing-hero"
          tileSize={118}
          gap={2}
          cornerRadius={4}
          amplitude={2.2}
          waveSpeed={0.46}
          frequency={13}
          waveWidth={0.07}
          fadeTime={0.5}
          liftHeight={38}
          perspective={1300}
          tilt={0.45}
          shading={0.28}
          tint={[1, 0.4, 0.1]}
          tintStrength={0.38}
          idleRipples={4.5}
        >
          <div className="hero-content">
            <div className="hero-copy">
              <h1>{t(SITE_TAGLINE, "AI news and new papers, clearly summarized")}</h1>
              <p>
                {t(
                  "AI War theo dõi OpenAI, Anthropic, Google DeepMind và mười paper AI nổi bật mỗi tuần, rồi kể lại ngắn gọn để bạn nắm được điều chính trong vài phút.",
                  "AI War follows OpenAI, Anthropic, Google DeepMind, and ten top AI papers a week, then sums them up so you get the main points in a few minutes.",
                )}
              </p>
              <div className="hero-actions">
                <Link className="hero-cta" href={localePath("/papers", locale)}>
                  {t("Đọc paper mới nhất", "Read the latest papers")} <ArrowRight size={17} />
                </Link>
                <Link className="hero-secondary" href="/login?mode=signup">{t("Tạo tài khoản miễn phí", "Create a free account")}</Link>
              </div>
            </div>

            {posts.length ? (
              <section className="hero-posts" aria-labelledby="bai-moi">
                <h2 id="bai-moi">{t("Bài mới từ các lab", "New from the labs")}</h2>
                <ul>
                  {posts.map((post) => (
                    <li key={post.id}>
                      {/* Members open the article; guests are asked to sign in first. */}
                      <Link href={articlePath(post)} prefetch={false}>
                        <img src={LABS[post.source_id]?.logo} alt="" width={26} height={26} />
                        <span>
                          <strong lang="en">{post.title}</strong>
                          <small>
                            {LABS[post.source_id]?.name}, <time dateTime={post.published_at}>{formatDate(post.published_at, locale, { year: false, timeZone: "UTC" })}</time>
                          </small>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </Grid>

        {papers.length ? (
          <section className="home-section" aria-labelledby="paper">
            <div className="home-head">
              <h2 id="paper">{t("Paper AI nổi bật, giải thích dễ hiểu", "Top AI papers, explained simply")}</h2>
              <p>
                {t(
                  "Mỗi bài cho bạn biết paper giải quyết vấn đề gì, làm thế nào, kết quả ra sao và còn hạn chế gì. Danh sách do",
                  "Each guide covers the problem, the approach, the results, and the limitations. The list is picked by",
                )}{" "}
                <a href={DAIR_LIST_URL} target="_blank" rel="noopener noreferrer">DAIR.AI</a>
                {t(" tuyển chọn.", ".")}
              </p>
            </div>
            <div className="paper-grid">
              {papers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} heading="h3" locale={locale} />
              ))}
            </div>
            <Link className="home-more" href={localePath("/papers", locale)}>{t("Xem tất cả paper AI theo tuần", "See all AI papers by week")} <ArrowRight size={16} /></Link>
          </section>
        ) : null}

        {latest ? (
          <section className="home-section home-digest" aria-labelledby="ban-tin">
            <div className="home-head">
              <h2 id="ban-tin">{t("Bản tin AI hằng tuần", "Weekly AI digest")}</h2>
              <p>
                {t(
                  "Bận cả tuần? Đọc một bản tin để biết OpenAI, Anthropic và Google DeepMind vừa công bố gì.",
                  "Busy week? One digest tells you what OpenAI, Anthropic, and Google DeepMind just announced.",
                )}
              </p>
            </div>
            <div className="home-digest-list">
              <Link className="home-digest-latest" href={digestPath(latest, locale)}>
                <h3>{t("Tin AI tuần", "AI news,")} {formatWeekRange(latest.week_start, latest.week_end, locale)}</h3>
                <p lang={latest.text_locale ?? "vi"}>{compactText(latest.overall_summary, 420)}</p>
                <span>
                  {t("Đọc bản tin", "Read the digest")}, {latest.articles_considered} {t("bài viết", "articles")}
                </span>
              </Link>
              {older.length ? (
                <ul>
                  {older.map((digest) => (
                    <li key={digest.id}>
                      <Link href={digestPath(digest, locale)}>
                        {t("Tin AI tuần", "AI news,")} {formatWeekRange(digest.week_start, digest.week_end, locale)}
                        <small>{digest.articles_considered} {t("bài viết", "articles")}</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Link className="home-more" href={localePath("/digest", locale)}>{t("Xem tất cả bản tin tuần", "See all weekly digests")} <ArrowRight size={16} /></Link>
            </div>
          </section>
        ) : null}

        <section className="home-member" id="dong-tin" aria-labelledby="dong-tin-title">
          <div>
            <h2 id="dong-tin-title">{t("Dòng tin AI của riêng bạn", "Your own AI news feed")}</h2>
            <p>
              {t(
                "Tài khoản miễn phí mở toàn bộ bài đăng từ các lab, cập nhật nhiều lần mỗi ngày.",
                "A free account opens every post from the labs, updated several times a day.",
              )}
            </p>
            <Link className="hero-cta" href="/login?mode=signup">
              {t("Tạo tài khoản miễn phí", "Create a free account")} <ArrowRight size={17} />
            </Link>
          </div>
          <dl>
            {MEMBER_FEATURES[locale].map((feature) => (
              <div key={feature.title}>
                <dt>{feature.title}</dt>
                <dd>{feature.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="home-section home-questions" id="hoi-dap" aria-labelledby="hoi-dap-title">
          <h2 id="hoi-dap-title">{t("Hỏi đáp về AI War", "About AI War")}</h2>
          <div>
            {QUESTIONS[locale].map((item) => (
              <article key={item.question}>
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <img src="/assets/aiwar-logo-mark.png" alt="AI War" width={130} height={37} loading="lazy" />
        <nav aria-label={t("Cuối trang", "Footer")}>
          <Link href={localePath("/papers", locale)}>{t("Paper AI nổi bật", "Top AI papers")}</Link>
          <Link href={localePath("/digest", locale)}>{t("Tin AI hằng tuần", "Weekly AI news")}</Link>
          <Link href={localePath("/industries", locale)}>{t("AI theo ngành", "AI by industry")}</Link>
          <Link href="/login">{t("Đăng nhập", "Sign in")}</Link>
        </nav>
      </footer>
    </div>
  );
}
