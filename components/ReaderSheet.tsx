"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";

// Matches the closing animation in globals.css.
const CLOSE_MS = 180;

const CloseSheetContext = createContext<(() => void) | null>(null);

/** Raised sheet that shows an article over the page it was opened from. Closes with X, Escape, a click outside, or browser Back. */
export function ReaderSheet({ children, label }: { children: ReactNode; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;

    dialog?.showModal();
    // Focus the panel, not the X, so the keyboard scrolls the article.
    panelRef.current?.focus({ preventScroll: true });
    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = previousOverflow;
      dialog?.close();
    };
  }, []);

  // A related article replaces this one in the same sheet; start it at the top.
  useEffect(() => {
    panelRef.current?.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => router.back(), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing, router]);

  const close = () => setClosing(true);

  return (
    <dialog
      ref={dialogRef}
      className={`reader-sheet ${closing ? "is-closing" : ""}`}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Keep Escape from also closing the weekly journal panel underneath.
        event.preventDefault();
        event.nativeEvent.stopPropagation();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div ref={panelRef} className="reader-panel" tabIndex={-1}>
        <CloseSheetContext.Provider value={close}>{children}</CloseSheetContext.Provider>
      </div>
    </dialog>
  );
}

/** Closes the sheet; on a standalone page it leads back to the list. */
export function ReaderCloseButton({ home = "/feed" }: { home?: string }) {
  const close = useContext(CloseSheetContext);
  const { t } = useLocale();

  return close ? (
    <button type="button" className="reader-close" onClick={close} aria-label={t("Đóng", "Close")}>
      <X size={18} />
    </button>
  ) : (
    <Link className="reader-close" href={home} aria-label={t("Đóng và về danh sách", "Close and go to the list")}>
      <X size={18} />
    </Link>
  );
}
