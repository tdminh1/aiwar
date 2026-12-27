import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AuthErrorRedirect } from "@/components/AuthErrorRedirect";
import { Grid } from "@/components/canvasui/Grid/Grid";
import { PaperCard } from "@/components/PaperCard";
import type { LabPost } from "@/lib/articles";
import { formatDigestWeekVi } from "@/lib/digest-format";
import { DAIR_LIST_URL } from "@/lib/paper-format";
import { articlePath, digestPath } from "@/lib/routing";
import { compactText, SITE_TAGLINE } from "@/lib/seo";
import type { PaperListItem, WeeklyDigest } from "@/lib/types";

const LABS: Record<string, { name: string; logo: string }> = {
  openai: { name: "OpenAI", logo: "/assets/openai-logo.webp" },
  anthropic: { name: "Anthropic", logo: "/assets/anthropic-logo.png" },
  deepmind: { name: "Google DeepMind", logo: "/assets/deepmind-logo.webp" },
};

const MEMBER_FEATURES = [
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
];

const QUESTIONS = [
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
      "Claude, mô hình AI của Anthropic, viết tóm tắt từ nội dung bài gốc. AI vẫn có thể sai, nên bài nào cũng có link nguồn để bạn đối chiếu.",
  },
  {
    question: "Bao lâu có nội dung mới?",
    answer:
      "Dòng tin được cập nhật nhiều lần mỗi ngày. Bản tin tuần đăng vào thứ Hai, còn danh sách paper có thêm mười paper mỗi tuần.",
  },
];

const day = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", timeZone: "UTC" });

type LandingPageProps = {
  posts: LabPost[];
  papers: PaperListItem[];
  /** Newest first. */
  digests: WeeklyDigest[];
};

export function LandingPage({ posts, papers, digests }: LandingPageProps) {
  const [latest, ...older] = digests;

  return (
    <div className="public-landing">
      <AuthErrorRedirect />
      <header className="landing-nav">
        <Link className="landing-brand" href="/" aria-label="AI War, trang chủ">
          <img src="/assets/aiwar-logo-mark.png" alt="AI War" width={154} height={44} />
        </Link>
        <nav className="landing-links" aria-label="Điều hướng chính">
          <Link href="/papers">Paper AI</Link>
          <Link href="/digest">Bản tin tuần</Link>
          <a href="#dong-tin">Dòng tin</a>
          <a href="#hoi-dap">Hỏi đáp</a>
        </nav>
        <Link className="landing-signin" href="/login">Đăng nhập</Link>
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
              <h1>{SITE_TAGLINE}</h1>
              <p>
                AI War theo dõi OpenAI, Anthropic, Google DeepMind và mười paper AI nổi bật mỗi tuần, rồi kể lại ngắn gọn
                để bạn nắm được điều chính trong vài phút.
              </p>
              <div className="hero-actions">
                <Link className="hero-cta" href="/papers">
                  Đọc paper mới nhất <ArrowRight size={17} />
                </Link>
                <Link className="hero-secondary" href="/login?mode=signup">Tạo tài khoản miễn phí</Link>
              </div>
            </div>

            {posts.length ? (
              <section className="hero-posts" aria-labelledby="bai-moi">
                <h2 id="bai-moi">Bài mới từ các lab</h2>
                <ul>
                  {posts.map((post) => (
                    <li key={post.id}>
                      {/* Members open the article; guests are asked to sign in first. */}
                      <Link href={articlePath(post)} prefetch={false}>
                        <img src={LABS[post.source_id]?.logo} alt="" width={26} height={26} />
                        <span>
                          <strong lang="en">{post.title}</strong>
                          <small>
                            {LABS[post.source_id]?.name}, <time dateTime={post.published_at}>{day.format(new Date(post.published_at))}</time>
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
              <h2 id="paper">Paper AI nổi bật, giải thích dễ hiểu</h2>
              <p>
                Mỗi bài cho bạn biết paper giải quyết vấn đề gì, làm thế nào, kết quả ra sao và còn hạn chế gì. Danh sách do{" "}
                <a href={DAIR_LIST_URL} target="_blank" rel="noopener noreferrer">DAIR.AI</a> tuyển chọn.
              </p>
            </div>
            <div className="paper-grid">
              {papers.map((paper) => (
                <PaperCard key={paper.id} paper={paper} heading="h3" />
              ))}
            </div>
            <Link className="home-more" href="/papers">Xem tất cả paper AI theo tuần <ArrowRight size={16} /></Link>
          </section>
        ) : null}

        {latest ? (
          <section className="home-section home-digest" aria-labelledby="ban-tin">
            <div className="home-head">
              <h2 id="ban-tin">Bản tin AI hằng tuần</h2>
              <p>Bận cả tuần? Đọc một bản tin để biết OpenAI, Anthropic và Google DeepMind vừa công bố gì.</p>
            </div>
            <div className="home-digest-list">
              <Link className="home-digest-latest" href={digestPath(latest)}>
                <h3>Tin AI tuần {formatDigestWeekVi(latest.week_start, latest.week_end)}</h3>
                <p>{compactText(latest.overall_summary, 420)}</p>
                <span>Đọc bản tin, {latest.articles_considered} bài viết</span>
              </Link>
              {older.length ? (
                <ul>
                  {older.map((digest) => (
                    <li key={digest.id}>
                      <Link href={digestPath(digest)}>
                        Tin AI tuần {formatDigestWeekVi(digest.week_start, digest.week_end)}
                        <small>{digest.articles_considered} bài viết</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Link className="home-more" href="/digest">Xem tất cả bản tin tuần <ArrowRight size={16} /></Link>
            </div>
          </section>
        ) : null}

        <section className="home-member" id="dong-tin" aria-labelledby="dong-tin-title">
          <div>
            <h2 id="dong-tin-title">Dòng tin AI của riêng bạn</h2>
            <p>Tài khoản miễn phí mở toàn bộ bài đăng từ các lab, cập nhật nhiều lần mỗi ngày.</p>
            <Link className="hero-cta" href="/login?mode=signup">
              Tạo tài khoản miễn phí <ArrowRight size={17} />
            </Link>
          </div>
          <dl>
            {MEMBER_FEATURES.map((feature) => (
              <div key={feature.title}>
                <dt>{feature.title}</dt>
                <dd>{feature.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="home-section home-questions" id="hoi-dap" aria-labelledby="hoi-dap-title">
          <h2 id="hoi-dap-title">Hỏi đáp về AI War</h2>
          <div>
            {QUESTIONS.map((item) => (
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
        <nav aria-label="Cuối trang">
          <Link href="/papers">Paper AI nổi bật</Link>
          <Link href="/digest">Tin AI hằng tuần</Link>
          <Link href="/login">Đăng nhập</Link>
        </nav>
      </footer>
    </div>
  );
}
