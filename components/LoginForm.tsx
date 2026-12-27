"use client";

import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useLocale } from "@/components/LocaleProvider";
import { authErrorMessage, safeNextPath } from "@/lib/auth-utils";
import { localePath } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t } = useLocale();
  const initialError = useMemo(() => {
    const value = searchParams.get("error");
    if (value === "confirmation_failed" || value === "reset_link_invalid") {
      return t(
        "Link trong email không hợp lệ hoặc đã hết hạn. Hãy yêu cầu email mới ở bên dưới.",
        "That email link is invalid or has expired. Request a new email below.",
      );
    }
    if (value === "session_expired") {
      return t("Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.", "Your session expired. Sign in again to continue.");
    }
    return "";
  }, [searchParams, t]);
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(
    searchParams.get("mode") === "signup" ? "signup" : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [message, setMessage] = useState("");
  // The error from the address shows until the reader does something.
  const [ownError, setError] = useState<string | null>(null);
  const error = ownError ?? initialError;
  const nextPath = useMemo(() => {
    return safeNextPath(searchParams.get("next"));
  }, [searchParams]);

  function confirmationCallbackUrl() {
    return `${window.location.origin}/auth/callback`;
  }

  function recoveryCallbackUrl() {
    return `${window.location.origin}/auth/recovery`;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) {
          if (authError.code === "email_not_confirmed" || /email not confirmed/i.test(authError.message)) setCanResend(true);
          throw authError;
        }
        router.replace(nextPath);
        router.refresh();
        return;
      }

      if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: recoveryCallbackUrl(),
        });
        if (authError) throw authError;
        setMessage(t(
            "Đã gửi email đặt lại mật khẩu. Hãy mở link trong email để tiếp tục.",
            "Password reset email sent. Open the link in that email to continue.",
          ));
        return;
      }

      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: confirmationCallbackUrl() },
      });
      if (authError) throw authError;
      if (data.session) {
        router.replace(nextPath);
        router.refresh();
      } else {
        setMessage(t(
            "Đã tạo tài khoản. Hãy xác nhận qua email rồi đăng nhập.",
            "Account created. Check your email to confirm, then sign in.",
          ));
        setCanResend(true);
        setMode("signin");
      }
    } catch (authError) {
      const action = mode === "signin" ? "sign-in" : mode === "signup" ? "sign-up" : "reset";
      setError(authErrorMessage(authError, action, locale));
    } finally {
      setIsLoading(false);
    }
  }

  async function resendConfirmation() {
    if (!email.trim() || isResending) return;
    setIsResending(true);
    setError("");
    setMessage("");

    try {
      const { error: authError } = await createSupabaseBrowserClient().auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: confirmationCallbackUrl() },
      });
      if (authError) throw authError;
      setMessage(t("Đã gửi lại email xác nhận.", "A new confirmation email has been sent."));
    } catch (authError) {
      setError(authErrorMessage(authError, "resend", locale));
    } finally {
      setIsResending(false);
    }
  }

  function changeMode(nextMode: "signin" | "signup" | "forgot") {
    setMode(nextMode);
    setError("");
    setMessage("");
    setCanResend(false);
  }

  return (
    <main className="auth-page" lang={locale}>
      <section className="auth-brand-panel">
        <Link href={localePath("/", locale)} className="auth-back"><ArrowLeft size={14} /> {t("Về AI War", "Back to AI War")}</Link>
        <div>
          <span className="hero-kicker"><i /> {t("Dành cho thành viên", "Member intelligence")}</span>
          <h1>{t("Tin quan trọng", "Signal starts")}<br /><em>{t("ở bên trong.", "on the inside.")}</em></h1>
          <p>
            {t(
              "Đăng nhập để xem tin mới từ các lab AI, bộ lọc, chủ đề và link bài gốc.",
              "Sign in to access the live frontier AI feed, filters, topics, and primary-source links.",
            )}
          </p>
        </div>
        <span className="auth-secure"><LockKeyhole size={13} /> {t("Bảo mật bởi Supabase Auth", "Secured by Supabase Auth")}</span>
      </section>

      <section className="auth-form-panel">
        <LanguageSwitch />
        <form className="auth-form" onSubmit={submit}>
          <img src="/assets/aiwar-logo-mark.png" alt="AI War" />
          <div>
            <span className="landing-eyebrow">
              {mode === "signin"
                ? t("Chào mừng trở lại", "Welcome back")
                : mode === "signup"
                  ? t("Thành viên mới", "New member")
                  : t("Khôi phục tài khoản", "Account recovery")}
            </span>
            <h2>
              {mode === "signin"
                ? t("Đăng nhập để đọc tin", "Enter the intelligence feed")
                : mode === "signup"
                  ? t("Tạo tài khoản AI War", "Create your AI War account")
                  : t("Đặt lại mật khẩu", "Reset your password")}
            </h2>
          </div>

          <label>
            <span>Email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@company.com" />
          </label>
          {mode !== "forgot" ? (
            <label>
              <span className="auth-label-row">
                {t("Mật khẩu", "Password")}
                {mode === "signin" ? (
                  <button type="button" onClick={() => changeMode("forgot")}>{t("Quên mật khẩu?", "Forgot password?")}</button>
                ) : null}
              </span>
              <div className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  placeholder={t("Ít nhất 6 ký tự", "At least 6 characters")}
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          ) : null}

          {error ? <p className="auth-message error" role="alert">{error}</p> : null}
          {message ? <p className="auth-message success" role="status">{message}</p> : null}
          {canResend ? (
            <button className="auth-inline-action" type="button" onClick={resendConfirmation} disabled={isResending}>
              {isResending ? t("Đang gửi...", "Sending...") : t("Gửi lại email xác nhận", "Resend confirmation email")}
            </button>
          ) : null}

          <button className="auth-submit" type="submit" disabled={isLoading}>
            {isLoading
              ? t("Vui lòng đợi...", "Please wait...")
              : mode === "signin"
                ? t("Đăng nhập", "Sign in")
                : mode === "signup"
                  ? t("Tạo tài khoản", "Create account")
                  : t("Gửi email đặt lại", "Send reset email")}
            {!isLoading ? <ArrowRight size={16} /> : null}
          </button>

          <p className="auth-switch">
            {mode === "signin"
              ? t("Chưa có tài khoản?", "No account yet?")
              : mode === "signup"
                ? t("Đã có tài khoản?", "Already have an account?")
                : t("Đã nhớ mật khẩu?", "Remembered your password?")}{" "}
            <button type="button" onClick={() => changeMode(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? t("Tạo tài khoản", "Create one") : t("Đăng nhập", "Sign in")}
            </button>
          </p>
        </form>
      </section>
    </main>
  );
}
