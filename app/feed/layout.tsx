import type { ReactNode } from "react";

// `modal` holds an article opened from the feed (app/feed/@modal), so the feed
// stays mounted, with its filters and scroll position, underneath it.
export default function FeedLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <div lang="en">
      {children}
      {modal}
    </div>
  );
}
