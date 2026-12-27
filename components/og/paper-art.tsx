import "server-only";

import { PaperArtDrawing } from "@/components/PaperArt";
import { type PaperTopic, paperTopic } from "@/lib/paper-topic";
import type { Paper } from "@/lib/types";

// Ground, line, and accent of each subject: the .art-* colours in app/globals.css.
const COLORS: Record<PaperTopic, [string, string, string]> = {
  team: ["#F2602A", "#FFF3EA", "#1E1F1F"],
  memory: ["#2B43B8", "#DCE3FF", "#FFC94D"],
  improve: ["#0E5C46", "#D3F0E2", "#FF8A4F"],
  safety: ["#6A2350", "#F9DCEB", "#FFC94D"],
  harness: ["#1E1F1F", "#FBFAF6", "#FF6719"],
  training: ["#F3BC3C", "#4A3300", "#C8330F"],
  model: ["#A9D3E0", "#16404F", "#F2602A"],
};

/** A paper's cover as a picture: share images have no stylesheet, so its colours go inside. */
export async function paperArtPicture(paper: Pick<Paper, "id" | "title">, width: number, height: number) {
  // Next.js does not let app code import this at the top of a file.
  const { renderToStaticMarkup } = await import("react-dom/server");
  const [ground, line, accent] = COLORS[paperTopic(paper)];
  const styles = `
    .art-line { fill: none; stroke: ${line}; stroke-width: 1.6; opacity: 0.6; }
    .art-faint { opacity: 0.2; }
    .art-dash { stroke-dasharray: 5 7; }
    .art-fill { fill: ${line}; }
    .art-soft { fill: ${line}; opacity: 0.45; }
    .art-ground { fill: ${ground}; }
    .art-plate { fill: ${ground}; stroke: ${line}; stroke-width: 2; }
    .art-hot { fill: ${accent}; }
    .art-hot-line { fill: none; stroke: ${accent}; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }`;
  const svg = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height}>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <rect width="100%" height="100%" fill={ground} />
      <PaperArtDrawing paper={paper} />
    </svg>,
  );
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
