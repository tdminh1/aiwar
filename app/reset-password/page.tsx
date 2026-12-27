import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getConfirmedUser } from "@/lib/supabase/auth-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLocale());
  return {
    title: t("Đặt lại mật khẩu", "Reset password"),
    description: t("Chọn mật khẩu mới cho tài khoản AI War của bạn.", "Choose a new password for your AI War account."),
    robots: { index: false, follow: false },
  };
}

export default async function ResetPasswordPage() {
  const user = await getConfirmedUser();
  if (!user) redirect("/login?error=reset_link_invalid");

  return <ResetPasswordForm email={user.email || translator(await getLocale())("tài khoản của bạn", "your account")} />;
}
