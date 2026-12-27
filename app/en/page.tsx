import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "AI War: AI news and new papers, summarized" },
  description:
    "Follow AI news from OpenAI, Anthropic, and Google DeepMind, plus ten top AI papers a week, in clear summaries with links to the originals.",
};

export default function EnglishHome() {
  return <HomePage locale="en" />;
}
