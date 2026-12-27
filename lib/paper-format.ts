import type { Paper } from "@/lib/types";

export const DAIR_LIST_URL = "https://github.com/dair-ai/AI-Papers-of-the-Week";

const shortDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fullDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** "Dec 14 – Dec 20" */
export function formatWeek(week: Pick<Paper, "week_start" | "week_end">) {
  return `${shortDay.format(new Date(week.week_start))} – ${shortDay.format(new Date(week.week_end))}`;
}

const LATEX_SYMBOLS: Record<string, string> = { times: "×", rightarrow: "→", sim: "~", pm: "±", leq: "≤", geq: "≥" };
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** arXiv titles and abstracts may contain LaTeX, e.g. "\textbf{MemCtrl}" or "10$\times$". */
export function withoutLatex(text: string) {
  return text
    .replace(/\\(times|rightarrow|sim|pm|leq|geq)\b/g, (_, name: string) => LATEX_SYMBOLS[name])
    .replace(/\\(?:text\w*|emph|math\w+)\{([^{}]*)\}/g, "$1")
    .replace(/(?<!\\)\$([^$\n]{1,40})(?<!\\)\$/g, (_, math: string) =>
      math.replace(/\^\{?(\d)\}?/g, (_match, digit: string) => SUPERSCRIPTS[Number(digit)]).replace(/[{}]/g, ""),
    )
    .replace(/\\([%&_#$])/g, "$1");
}

export function formatPaperDate(value: string) {
  return fullDay.format(new Date(value));
}
