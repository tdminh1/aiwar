import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";

// English copies of the cached public pages. Readers who chose English get them
// at the usual addresses, without /en, through the rewrites in next.config.ts.
export const metadata: Metadata = {
  // Search engines index the Vietnamese pages, which own these addresses.
  robots: { index: false, follow: true },
};

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <LocaleProvider locale="en">{children}</LocaleProvider>;
}
