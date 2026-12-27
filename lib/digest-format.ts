// Pure date formatting, no Supabase/Claude API access — deliberately free of
// "server-only" so it can be imported from both server pages
// (app/digest/**) and client components (components/DigestPanel.tsx).

import type { ArticleCategory } from "@/lib/types";

/** Section names on the public, Vietnamese digest pages. */
export const DIGEST_CATEGORY_NAMES: Record<ArticleCategory, string> = {
  models: "Mô hình mới",
  research: "Nghiên cứu",
  product: "Sản phẩm và nền tảng",
  safety: "An toàn AI",
  science: "Khoa học và ứng dụng",
  policy: "Chính sách và xã hội",
  company: "Công ty và hợp tác",
  announcements: "Thông báo khác",
};

export function formatDigestWeekRange(weekStart: string, weekEnd: string) {
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const start = new Date(`${weekStart}T00:00:00.000Z`);
  const end = new Date(`${weekEnd}T00:00:00.000Z`);
  const yearSuffix = start.getUTCFullYear() !== new Date().getUTCFullYear() ? `, ${start.getUTCFullYear()}` : "";
  return `${formatter.format(start)} – ${formatter.format(end)}${yearSuffix}`;
}

/** "14–20/12/2026", "30/11–6/12/2026", "28/12/2026–3/1/2027" */
export function formatDigestWeekVi(weekStart: string, weekEnd: string) {
  const [startYear, startMonth, startDay] = weekStart.split("-").map(Number);
  const [endYear, endMonth, endDay] = weekEnd.split("-").map(Number);
  const end = `${endDay}/${endMonth}/${endYear}`;
  if (startYear !== endYear) return `${startDay}/${startMonth}/${startYear}–${end}`;
  return startMonth === endMonth ? `${startDay}–${end}` : `${startDay}/${startMonth}–${end}`;
}
