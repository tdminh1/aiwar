import type { ReactNode } from "react";
import { PublicTopbar } from "@/components/PublicTopbar";

export default function EnglishIndustriesLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PublicTopbar />
      {children}
    </>
  );
}
