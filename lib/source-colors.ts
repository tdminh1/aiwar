/** Each source's color on the launch site and on the artwork of articles without a picture. */
const SOURCE_COLORS: Record<string, string> = {
  openai: "#10a37f",
  anthropic: "#d97757",
  deepmind: "#4285f4",
  techcrunch: "#8bc34a",
  aiweekly: "#f2c14e",
};

export const sourceColor = (sourceId: string) => SOURCE_COLORS[sourceId] ?? "#ff6719";

/** A number from 0 to 1 that is always the same for the same text. */
export function steadyNumber(text: string, salt = 0) {
  let hash = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  hash ^= hash >>> 13;
  return (hash >>> 0) / 4294967296;
}
