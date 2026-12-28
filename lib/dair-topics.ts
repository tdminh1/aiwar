import type { Locale } from "@/lib/i18n";

/** The topics DAIR.AI Academy sorts its papers by, largest first. `source` is its own name for the topic. */
export const DAIR_TOPICS = [
  { slug: "agents", source: "Agents", vi: "Agent", en: "Agents" },
  { slug: "evaluation", source: "Evaluation", vi: "Đánh giá", en: "Evaluation" },
  { slug: "training", source: "Training", vi: "Huấn luyện", en: "Training" },
  { slug: "reasoning", source: "Reasoning", vi: "Suy luận", en: "Reasoning" },
  { slug: "memory", source: "Memory", vi: "Bộ nhớ", en: "Memory" },
  { slug: "safety", source: "Safety", vi: "An toàn", en: "Safety" },
  { slug: "code", source: "Code", vi: "Lập trình", en: "Code" },
  { slug: "reinforcement-learning", source: "Reinforcement Learning", vi: "Học tăng cường", en: "Reinforcement learning" },
  { slug: "efficiency", source: "Efficiency", vi: "Hiệu quả tính toán", en: "Efficiency" },
  { slug: "multimodal", source: "Multimodal", vi: "Đa phương thức", en: "Multimodal" },
] as const;

export type DairTopic = (typeof DAIR_TOPICS)[number]["slug"];

export const findTopic = (slug: string | null | undefined) => DAIR_TOPICS.find((topic) => topic.slug === slug) ?? null;

export const topicName = (slug: string, locale: Locale) => findTopic(slug)?.[locale] ?? slug;
