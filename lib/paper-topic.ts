import type { Locale } from "@/lib/i18n";
import type { Paper } from "@/lib/types";

export type PaperTopic = "team" | "memory" | "improve" | "safety" | "harness" | "training" | "model";

export const PAPER_TOPIC_NAMES: Record<PaperTopic, Record<Locale, string>> = {
  team: { vi: "Nhiều agent", en: "Multi-agent" },
  memory: { vi: "Bộ nhớ và ngữ cảnh", en: "Memory and context" },
  improve: { vi: "Tự cải tiến", en: "Self-improvement" },
  safety: { vi: "An toàn AI", en: "AI safety" },
  harness: { vi: "Harness và lập trình", en: "Harness and coding" },
  training: { vi: "Huấn luyện", en: "Training" },
  model: { vi: "Mô hình và phương pháp", en: "Models and methods" },
};

// The first match wins, so narrow subjects come before broad ones.
const RULES: Array<[PaperTopic, RegExp]> = [
  ["safety", /\b(safe|safety|rules?|self-govern|moral|backdoors?|poisoning|hallucinat\w*)\b/i],
  ["team", /\b(multi-agent|agent teams?|swarms?|orchestrat(?:or|ion)s?|teammates|generative agents|model collaboration)\b/i],
  ["memory", /\b(memory|memories|(?<!in-)context|retriev\w+|rerank\w*|embed\w*)\b/i],
  ["improve", /\b(self-improv\w*|self-evolv\w*|recursive\w*|RSI|co-evolution|autoresearch|autonomous research|lifelong|continual)\b/i],
  ["harness", /\b(harness\w*|coding agents?|prompt optimi\w+|skills?|sandbox|code|containers?)\b/i],
  ["training", /\b(reinforcement|\w*RL|train\w*|learning|learners|distill\w*|weights|quantization|kernel)\b/i],
];

/** Subject of a paper, judged by its title and used to pick its illustration. */
export function paperTopic({ title }: Pick<Paper, "title">): PaperTopic {
  return RULES.find(([, pattern]) => pattern.test(title))?.[0] ?? "model";
}
