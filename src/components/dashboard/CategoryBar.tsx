import Link from "next/link";
import type { Category } from "@/db/schema";
import type { CategoryFilter } from "@/lib/articles";
import AddCategoryButton from "./AddCategoryButton";

const tabBase = "rounded-full border px-4 py-1.5 text-sm transition-colors";
const tabDefault = `${tabBase} border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50`;
const tabActive = `${tabBase} border-indigo-600 bg-indigo-600 font-medium text-white`;
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

export default function CategoryBar({
  categories,
  selected,
}: {
  categories: Category[];
  selected: CategoryFilter;
}) {
  // 순서: 전체 → 등록된 카테고리(생성순) → 미분류 → [+ 추가] (ui.md 3.3)
  const tabs: { key: CategoryFilter; label: string; href: string }[] = [
    { key: "all", label: "전체", href: "/dashboard" },
    ...categories.map((c) => ({
      key: c.id,
      label: c.name,
      href: `/dashboard?category=${c.id}`,
    })),
    { key: "none", label: "미분류", href: "/dashboard?category=none" },
  ];

  return (
    <nav aria-label="카테고리" className="flex flex-wrap items-center gap-2">
      {tabs.map((tab) => {
        const active = tab.key === selected;
        return (
          <Link
            key={String(tab.key)}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`${active ? tabActive : tabDefault} ${focusRing}`}
          >
            {tab.label}
          </Link>
        );
      })}
      <AddCategoryButton />
    </nav>
  );
}

export function CategoryBarSkeleton() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden>
      {[56, 88, 96, 104, 72].map((w) => (
        <div
          key={w}
          className="h-8 animate-pulse rounded-full bg-gray-200"
          style={{ width: w }}
        />
      ))}
    </div>
  );
}
