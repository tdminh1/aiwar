"use client";

import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useLocale } from "@/components/LocaleProvider";
import { authErrorMessage } from "@/lib/auth-utils";
import { localePath } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function ResetPasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    if (password !== confirmation) {
      setError(t("Hai mật khẩu không khớp.", "Passwords do not match."));
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const { error: authError } = await createSupabaseBrowserClient().auth.updateUser({ password });
      if (authError) throw authError;
      router.replace("/feed");
      router.refresh();
    } catch (authError) {
      setError(authErrorMessage(authError, "update-password", locale));
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-page" lang={locale}>
      <section className="auth-brand-panel">
        <Link href={localePath("/", locale)} className="auth-back">{t("Về AI War", "Back to AI War")}</Link>
        <div>
          <span className="hero-kicker"><i /> {t("Khôi phục an toàn", "Secure recovery")}</span>
          <h1>{t("Đổi mật khẩu.", "Reset access.")}<br /><em>{t("Đọc tiếp ngay.", "Keep your signal.")}</em></h1>
          <p>{t("Chọn mật khẩu mới cho tài khoản AI War của bạn.", "Choose a new password for your private AI War intelligence feed.")}</p>
        </div>
        <span className="auth-secure"><LockKeyhole size={13} /> {t("Phiên khôi phục đã xác minh", "Verified recovery session")}</span>
      </section>

      <section className="auth-form-panel">
        <LanguageSwitch />
        <form className="auth-form" onSubmit={submit}>
          <img src="/assets/aiwar-logo-mark.png" alt="AI War" />
          <div>
            <span className="landing-eyebrow">{t("Mật khẩu mới", "New password")}</span>
            <h2>{t("Bảo vệ tài khoản", "Secure your account")}</h2>
            <p className="auth-form-description">{t("Đổi mật khẩu cho", "Updating password for")} {email}</p>
          </div>

          <label>
            <span>{t("Mật khẩu mới", "New password")}</span>
            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
                placeholder={t("Ít nhất 6 ký tự", "At least 6 characters")}
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <label>
            <span>{t("Nhập lại mật khẩu mới", "Confirm new password")}</span>
            <input
              type={showPassword ? "text" : "password"}
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              required
              minLength={6}
              placeholder={t("Nhập lại mật khẩu", "Enter the password again")}
            />
          </label>

          {error ? <p className="auth-message error" role="alert">{error}</p> : null}

          <button className="auth-submit" type="submit" disabled={isLoading}>
            {isLoading ? t("Đang đổi...", "Updating...") : t("Đổi mật khẩu", "Update password")}
            {!isLoading ? <ArrowRight size={16} /> : null}
          </button>
        </form>
      </section>
    </main>
  );
}
