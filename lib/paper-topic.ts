import type { Paper } from "@/lib/types";

export type PaperTopic = "team" | "memory" | "improve" | "safety" | "harness" | "training" | "model";

export const PAPER_TOPIC_NAMES: Record<PaperTopic, string> = {
  team: "Nhiều agent",
  memory: "Bộ nhớ và ngữ cảnh",
  improve: "Tự cải tiến",
  safety: "An toàn AI",
  harness: "Harness và lập trình",
  training: "Huấn luyện",
  model: "Mô hình và phương pháp",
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
