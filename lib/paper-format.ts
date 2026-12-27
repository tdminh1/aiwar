import { formatDigestWeekVi } from "@/lib/digest-format";
import type { Paper } from "@/lib/types";

export const DAIR_LIST_URL = "https://github.com/dair-ai/AI-Papers-of-the-Week";

const day = new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });

/** "14–20/12/2026" */
export function formatWeek(week: Pick<Paper, "week_start" | "week_end">) {
  return formatDigestWeekVi(week.week_start, week.week_end);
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
  return day.format(new Date(value));
}
