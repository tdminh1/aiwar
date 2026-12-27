import type { ReactNode } from "react";
import { PublicTopbar } from "@/components/PublicTopbar";

export default function EnglishDigestLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PublicTopbar />
      {children}
    </>
  );
}
