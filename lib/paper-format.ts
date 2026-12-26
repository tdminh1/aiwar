import type { Paper } from "@/lib/types";

export const DAIR_LIST_URL = "https://github.com/dair-ai/AI-Papers-of-the-Week";

const shortDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fullDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** "Dec 14 – Dec 20" */
export function formatWeek(week: Pick<Paper, "week_start" | "week_end">) {
  return `${shortDay.format(new Date(week.week_start))} – ${shortDay.format(new Date(week.week_end))}`;
}

export function formatPaperDate(value: string) {
  return fullDay.format(new Date(value));
}
