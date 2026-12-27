import type { Locale } from "@/lib/i18n";
import type { CategoryOption } from "@/lib/types";

export const CATEGORIES: CategoryOption[] = [
  { id: "all", name: "All articles" },
  { id: "models", name: "Models & Releases" },
  { id: "research", name: "Research" },
  { id: "product", name: "Product & Platform" },
  { id: "safety", name: "Safety & Alignment" },
  { id: "science", name: "Science & Applications" },
  { id: "policy", name: "Policy & Society" },
  { id: "company", name: "Company & Partnerships" },
  { id: "announcements", name: "Announcements" },
];

const VIETNAMESE_NAMES: Record<CategoryOption["id"], string> = {
  all: "Tất cả bài viết",
  models: "Mô hình mới",
  research: "Nghiên cứu",
  product: "Sản phẩm và nền tảng",
  safety: "An toàn AI",
  science: "Khoa học và ứng dụng",
  policy: "Chính sách và xã hội",
  company: "Công ty và hợp tác",
  announcements: "Thông báo khác",
};

export function categoryName(id: CategoryOption["id"], locale: Locale) {
  return locale === "vi" ? VIETNAMESE_NAMES[id] : (CATEGORIES.find((category) => category.id === id)?.name ?? id);
}
