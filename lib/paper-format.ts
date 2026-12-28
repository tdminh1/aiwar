import { formatWeekRange } from "@/lib/digest-format";
import type { Locale } from "@/lib/i18n";
import type { Paper } from "@/lib/types";

export const DAIR_LIST_URL = "https://github.com/dair-ai/AI-Papers-of-the-Week";
export const DAIR_ACADEMY_URL = "https://academy.dair.ai/papers";

/** "14–20/12/2026" or "Dec 14–20, 2026"; null for a paper in no weekly list. */
export function formatWeek(week: Pick<Paper, "week_start" | "week_end">, locale: Locale) {
  if (!week.week_start || !week.week_end) return null;
  return formatWeekRange(week.week_start, week.week_end, locale);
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
