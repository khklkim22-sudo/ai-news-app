import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/Header";
import CategoryBar, {
  CategoryBarSkeleton,
} from "@/components/dashboard/CategoryBar";
import NewsCard, { NewsCardSkeleton } from "@/components/dashboard/NewsCard";
import {
  getArticles,
  getCategories,
  parseCategoryFilter,
} from "@/lib/articles";

export const metadata: Metadata = {
  title: "대시보드 | AI 뉴스 수집기",
};

type SearchParams = PageProps<"/dashboard">["searchParams"];

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="min-h-full flex-1 bg-gray-50">
      <Header />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<CategoryBarSkeleton />}>
          <Categories searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<NewsGridSkeleton />}>
          <NewsGrid searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function Categories({ searchParams }: { searchParams: SearchParams }) {
  const [{ category }, categories] = await Promise.all([
    searchParams,
    getCategories(),
  ]);
  return (
    <CategoryBar
      categories={categories}
      selected={parseCategoryFilter(category)}
    />
  );
}

async function NewsGrid({ searchParams }: { searchParams: SearchParams }) {
  const filter = parseCategoryFilter((await searchParams).category);
  const { items: articles, fetchedAt: now } = await getArticles(filter);

  if (articles.length === 0) {
    return filter === "all" ? (
      <EmptyState
        title="아직 수집한 뉴스가 없습니다."
        description="오른쪽 위 '뉴스 가져오기'를 눌러 시작하세요."
      />
    ) : (
      <EmptyState title="이 카테고리에 해당하는 뉴스가 없습니다." />
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <li key={article.id}>
          <NewsCard article={article} now={now} />
        </li>
      ))}
    </ul>
  );
}

function NewsGridSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i}>
          <NewsCardSkeleton />
        </li>
      ))}
    </ul>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
      <p className="text-base font-medium text-gray-900">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      )}
    </div>
  );
}
