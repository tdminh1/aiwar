"use client";

import { Check, Circle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { markArticle, useReadChanges } from "@/components/read-state";

// Long enough to tell reading from opening an article by mistake.
const READ_AFTER_MS = 3_000;

/** Marks the open article as read after a moment, and lets the reader change that. */
export function ReadToggle({
  articleId,
  initialRead,
  kind = "articles",
}: {
  articleId: string;
  initialRead: boolean;
  kind?: "articles" | "papers";
}) {
  const { t } = useLocale();
  const read = useReadChanges().get(articleId) ?? initialRead;
  const [failed, setFailed] = useState(false);
  // Once settled, by the timer or by hand, the timer never overrides the reader.
  const settled = useRef(read);

  useEffect(() => {
    if (settled.current) return;
    const timer = setTimeout(() => {
      if (settled.current) return;
      settled.current = true;
      void markArticle(articleId, true, kind);
    }, READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [articleId, kind]);

  async function toggle() {
    settled.current = true;
    setFailed(false);
    if (!(await markArticle(articleId, !read, kind))) setFailed(true);
  }

  return (
    <span className="read-toggle-wrap">
      <button type="button" className={`read-toggle ${read ? "is-read" : ""}`} onClick={toggle}>
        {read ? <Check size={13} strokeWidth={2.5} /> : <Circle size={11} />}
        {read ? t("Đã đọc", "Read") : t("Đánh dấu đã đọc", "Mark as read")}
        {read ? <span>{t("Đánh dấu chưa đọc", "Mark as unread")}</span> : null}
      </button>
      {failed ? <span role="alert">{t("Chưa lưu được. Hãy thử lại.", "Could not save. Try again.")}</span> : null}
    </span>
  );
}
