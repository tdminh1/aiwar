import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { getLocale } from "@/lib/locale";

export default async function ResetPasswordLayout({ children }: { children: ReactNode }) {
  return <LocaleProvider locale={await getLocale()}>{children}</LocaleProvider>;
}
