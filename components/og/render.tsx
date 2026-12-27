import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import sharp from "sharp";
import { canResizeImage } from "@/lib/image-hosts";

export const OG_SIZE = { width: 1200, height: 630 };

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
const fonts = Promise.all([
  font("BricolageGrotesque-Headline-ExtraBold.ttf"),
  font("BricolageGrotesque-Text-SemiBold.ttf"),
]);

/** Draws a share image. JPEG, because chat apps skip previews that are too heavy. */
export async function shareImage(element: ReactElement) {
  const [headline, text] = await fonts;
  const drawn = new ImageResponse(element, {
    ...OG_SIZE,
    fonts: [
      { name: "Text", data: text, weight: 600 },
      { name: "Headline", data: headline, weight: 800 },
    ],
  });
  const jpeg = await sharp(Buffer.from(await drawn.arrayBuffer())).jpeg({ quality: 86, chromaSubsampling: "4:4:4" }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" },
  });
}

/** An article's picture, cropped to its place, or null when it cannot be used: the image is then drawn without it. */
export async function loadPhoto(url: string | null | undefined, width: number, height: number) {
  if (!url || !canResizeImage(url)) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const photo = await sharp(await response.arrayBuffer()).resize(width, height, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
    return `data:image/jpeg;base64,${photo.toString("base64")}`;
  } catch (error) {
    console.error("Share image drawn without its photo:", error instanceof Error ? error.message : error);
    return null;
  }
}
