"use client";

import { useEffect } from "react";

/** Supabase sends failed email links to the home page; the login page explains them. */
export function AuthErrorRedirect() {
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const errorCode = query.get("error_code") || fragment.get("error_code");
    if (!errorCode) return;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const loginUrl = new URL("/login", siteUrl);
    loginUrl.searchParams.set("error", errorCode === "otp_expired" ? "reset_link_invalid" : "confirmation_failed");
    window.location.replace(loginUrl.toString());
  }, []);

  return null;
}
