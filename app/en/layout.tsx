import type { ReactNode } from "react";
import { LocaleProvider, RememberEnglish } from "@/components/LocaleProvider";

// English versions of the public pages, at /en, /en/digest, and /en/papers.
export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider locale="en">
      <RememberEnglish />
      {children}
    </LocaleProvider>
  );
}
