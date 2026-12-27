// Pure date formatting, no Supabase/Claude API access — deliberately free of
// "server-only" so it can be imported from both server pages
// (app/digest/**) and client components (components/DigestPanel.tsx).

import type { Locale } from "@/lib/i18n";

/** "14–20/12/2026", "30/11–6/12/2026", "28/12/2026–3/1/2027" */
function formatWeekVi(weekStart: string, weekEnd: string) {
  const [startYear, startMonth, startDay] = weekStart.split("-").map(Number);
  const [endYear, endMonth, endDay] = weekEnd.split("-").map(Number);
  const end = `${endDay}/${endMonth}/${endYear}`;
  if (startYear !== endYear) return `${startDay}/${startMonth}/${startYear}–${end}`;
  return startMonth === endMonth ? `${startDay}–${end}` : `${startDay}/${startMonth}–${end}`;
}

/** "Dec 14–20, 2026", "Nov 30–Dec 6, 2026", "Dec 28, 2026–Jan 3, 2027" */
function formatWeekEn(weekStart: string, weekEnd: string) {
  const parts = (value: string) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date);
    return { month, day: date.getUTCDate(), year: date.getUTCFullYear() };
  };
  const start = parts(weekStart);
  const end = parts(weekEnd);
  const endMonth = start.month === end.month ? "" : `${end.month} `;
  const startYear = start.year === end.year ? "" : `, ${start.year}`;
  return `${start.month} ${start.day}${startYear}–${endMonth}${end.day}, ${end.year}`;
}

export function formatWeekRange(weekStart: string, weekEnd: string, locale: Locale) {
  return locale === "en" ? formatWeekEn(weekStart, weekEnd) : formatWeekVi(weekStart, weekEnd);
}

// Issues are counted by week from the first digest on the site.
const FIRST_ISSUE_WEEK = "2026-08-24";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function issueNumber(weekStart: string) {
  return Math.round((Date.parse(weekStart) - Date.parse(FIRST_ISSUE_WEEK)) / WEEK_MS) + 1;
}
