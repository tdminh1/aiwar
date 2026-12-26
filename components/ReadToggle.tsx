"use client";

import { Check, Circle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { markArticle, useReadChanges } from "@/components/read-state";

// Long enough to tell reading from opening an article by mistake.
const READ_AFTER_MS = 3_000;

/** Marks the open article as read after a moment, and lets the reader change that. */
export function ReadToggle({ articleId, initialRead }: { articleId: string; initialRead: boolean }) {
  const read = useReadChanges().get(articleId) ?? initialRead;
  const [failed, setFailed] = useState(false);
  // Once settled, by the timer or by hand, the timer never overrides the reader.
  const settled = useRef(read);

  useEffect(() => {
    if (settled.current) return;
    const timer = setTimeout(() => {
      if (settled.current) return;
      settled.current = true;
      void markArticle(articleId, true);
    }, READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [articleId]);

  async function toggle() {
    settled.current = true;
    setFailed(false);
    if (!(await markArticle(articleId, !read))) setFailed(true);
  }

  return (
    <span className="read-toggle-wrap">
      <button type="button" className={`read-toggle ${read ? "is-read" : ""}`} onClick={toggle}>
        {read ? <Check size={13} strokeWidth={2.5} /> : <Circle size={11} />}
        {read ? "Read" : "Mark as read"}
        {read ? <span>Mark as unread</span> : null}
      </button>
      {failed ? <span role="alert">Could not save. Try again.</span> : null}
    </span>
  );
}
