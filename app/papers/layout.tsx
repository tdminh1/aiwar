import { Bricolage_Grotesque } from "next/font/google";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { getLocale } from "@/lib/locale";

const display = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  variable: "--font-paper",
});

// `modal` holds a paper opened from the list, which stays mounted underneath.
export default async function PapersLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <div className={display.variable}>
      <LocaleProvider locale={await getLocale()}>
        {children}
        {modal}
      </LocaleProvider>
    </div>
  );
}
