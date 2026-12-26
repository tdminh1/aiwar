"use client";

import Image from "next/image";
import { useState } from "react";
import { canResizeImage } from "@/lib/image-hosts";

type Stage = "resized" | "original" | "failed";

/**
 * A remote thumbnail, resized to the space it takes. If resizing fails the
 * original is tried, then a placeholder is shown. Its box is sized by CSS.
 */
export function SafeImage({
  src,
  alt = "",
  sizes,
  loading = "eager",
}: {
  src: string;
  alt?: string;
  /** Displayed width, as in the HTML `sizes` attribute. */
  sizes: string;
  loading?: "eager" | "lazy";
}) {
  const [stage, setStage] = useState<Stage>(() => (canResizeImage(src) ? "resized" : "original"));

  if (stage === "failed") {
    return <span className="image-fallback" role="img" aria-label={alt || "Image unavailable"}>AI WAR</span>;
  }

  const handleError = () => setStage(stage === "resized" ? "original" : "failed");

  return (
    <Image
      key={stage}
      // An image can fail before React attaches onError, so check once on mount too.
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0) handleError();
      }}
      src={src}
      alt={alt}
      width={1600}
      height={900}
      sizes={sizes}
      loading={loading}
      unoptimized={stage === "original"}
      onError={handleError}
    />
  );
}
