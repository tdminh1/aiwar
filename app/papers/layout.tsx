import { Bricolage_Grotesque } from "next/font/google";
import type { ReactNode } from "react";

const display = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  variable: "--font-paper",
});

// `modal` holds a paper opened from the list, which stays mounted underneath.
export default function PapersLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <div className={display.variable}>
      {children}
      {modal}
    </div>
  );
}
