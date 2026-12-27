import { type Locale, translator } from "@/lib/i18n";

export type AuthAction = "sign-in" | "sign-up" | "reset" | "resend" | "update-password";

export function safeNextPath(value: string | null | undefined, fallback = "/feed") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }

  try {
    const base = new URL("https://aiwar.local");
    const resolved = new URL(value, base);
    if (resolved.origin !== base.origin) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

export function authErrorMessage(error: unknown, action: AuthAction, locale: Locale) {
  const t = translator(locale);
  const authError = error as { code?: string; message?: string } | null;
  const code = authError?.code?.toLowerCase() || "";
  const message = authError?.message?.toLowerCase() || "";

  if (code.includes("invalid_credentials") || message.includes("invalid login credentials")) {
    return t("Email hoặc mật khẩu không đúng.", "Email or password is incorrect.");
  }
  if (code.includes("email_not_confirmed") || message.includes("email not confirmed")) {
    return t(
      "Bạn cần xác nhận email trước khi đăng nhập. Có thể yêu cầu gửi lại email xác nhận ở bên dưới.",
      "Confirm your email before signing in. You can request a new confirmation email below.",
    );
  }
  if (code.includes("user_already_exists") || message.includes("already registered")) {
    return t(
      "Email này đã có tài khoản. Hãy đăng nhập hoặc đặt lại mật khẩu.",
      "An account already exists for this email. Sign in or reset your password.",
    );
  }
  if (code.includes("weak_password") || message.includes("password should")) {
    return t("Mật khẩu cần ít nhất 6 ký tự.", "Use a password with at least 6 characters.");
  }
  if (code.includes("same_password") || message.includes("different from the old password")) {
    return t(
      "Mật khẩu mới phải khác mật khẩu hiện tại.",
      "Choose a password that is different from your current password.",
    );
  }
  if (code.includes("rate_limit") || message.includes("rate limit") || message.includes("too many requests")) {
    return t("Bạn thử quá nhiều lần. Hãy đợi vài phút rồi thử lại.", "Too many attempts. Wait a few minutes, then try again.");
  }
  if (message.includes("failed to fetch") || message.includes("network")) {
    return t(
      "Không kết nối được tới dịch vụ đăng nhập. Hãy kiểm tra mạng rồi thử lại.",
      "AI War cannot reach the authentication service. Check your connection and try again.",
    );
  }

  const fallback: Record<AuthAction, string> = {
    "sign-in": t("Chưa đăng nhập được. Hãy thử lại.", "Could not sign in. Please try again."),
    "sign-up": t("Chưa tạo được tài khoản. Hãy thử lại.", "Could not create the account. Please try again."),
    reset: t("Chưa gửi được email đặt lại mật khẩu. Hãy thử lại.", "Could not send the password reset email. Please try again."),
    resend: t("Chưa gửi lại được email xác nhận. Hãy thử lại.", "Could not resend the confirmation email. Please try again."),
    "update-password": t("Chưa đổi được mật khẩu. Hãy thử lại.", "Could not update your password. Please try again."),
  };

  return fallback[action];
}

export function loginPathForCurrentPage() {
  if (typeof window === "undefined") return "/login";
  const next = `${window.location.pathname}${window.location.search}`;
  return `/login?error=session_expired&next=${encodeURIComponent(next)}`;
}
