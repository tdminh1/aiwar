// Where article thumbnails come from. Listed images are resized by next/image;
// anything else is shown as is. Paths are narrowed on shared hosts so nobody
// can use our image quota for other sites' files.
const THUMBNAIL_SOURCES = [
  { hostname: "images.ctfassets.net", path: "/kftzwdyauwt9/" },
  { hostname: "cdn.openai.com", path: "/" },
  { hostname: "assets.claude.com", path: "/" },
  { hostname: "www-cdn.anthropic.com", path: "/" },
  { hostname: "www.anthropic.com", path: "/api/opengraph-illustration" },
  { hostname: "cdn.sanity.io", path: "/images/4zrzovbb/" },
  { hostname: "storage.googleapis.com", path: "/gweb-uniblog-publish-prod/" },
  { hostname: "lh3.googleusercontent.com", path: "/" },
];

export const IMAGE_REMOTE_PATTERNS = THUMBNAIL_SOURCES.map(({ hostname, path }) => ({
  protocol: "https" as const,
  hostname,
  pathname: `${path}**`,
}));

export function canResizeImage(src: string) {
  if (!URL.canParse(src)) return false;
  const { protocol, hostname, port, pathname } = new URL(src);
  return (
    protocol === "https:" &&
    !port &&
    THUMBNAIL_SOURCES.some((source) => source.hostname === hostname && pathname.startsWith(source.path))
  );
}
