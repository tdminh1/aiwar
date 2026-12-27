import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";

export default function DigestLayout({ children }: { children: ReactNode }) {
  return <LocaleProvider locale="vi">{children}</LocaleProvider>;
}
