import type { Metadata } from "next";
import { Suspense } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập",
  description: "Đăng nhập để đọc tin AI trên AI War.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <LocaleProvider locale="vi">
      <Suspense><LoginForm /></Suspense>
    </LocaleProvider>
  );
}
