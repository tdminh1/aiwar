import { ImageResponse } from "next/og";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { getPaper } from "@/lib/papers";
import { paperIdFromSlug } from "@/lib/routing";
import { compactText, SITE_NAME } from "@/lib/seo";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const id = paperIdFromSlug((await params).slug);
  const [paper, summary] = await Promise.all([getPaper(id), id ? getSavedPaperSummary(id, "vi") : null]);
  const title = compactText(summary?.headline ?? paper?.title ?? "Paper AI nổi bật mỗi tuần", 230);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#1e1f1f",
          color: "#fbfaf6",
          padding: 70,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
          <div style={{ color: "#ff6719" }}>{SITE_NAME}</div>
          <div style={{ color: "#b5b3ad" }}>Đọc nhanh paper AI</div>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 150 ? 44 : 54, lineHeight: 1.28 }}>{title}</div>
        <div style={{ display: "flex", color: "#b5b3ad", fontSize: 24 }}>{paper && summary ? compactText(paper.title, 90) : ""}</div>
      </div>
    ),
    size,
  );
}
