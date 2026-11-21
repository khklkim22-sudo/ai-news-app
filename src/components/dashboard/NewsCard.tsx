import type { ArticleSource } from "@/db/schema";
import type { ArticleListItem } from "@/lib/articles";
import { formatPublishedAt } from "@/lib/format";

const SOURCES: Record<ArticleSource, { label: string; badge: string }> = {
  techcrunch: { label: "TechCrunch", badge: "bg-green-50 text-green-700" },
  theverge: { label: "The Verge", badge: "bg-violet-50 text-violet-700" },
};

const badge = "rounded-full px-2 py-0.5 text-xs font-medium";

export default function NewsCard({
  article,
  now,
}: {
  article: ArticleListItem;
  now: number;
}) {
  const source = SOURCES[article.source];

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:border-gray-300 hover:shadow-md">
      {/* 이미지 영역은 항상 둔다 (없으면 출처 이름 표시) */}
      <div className="flex aspect-[16/9] items-center justify-center bg-gray-100">
        {article.imageUrl ? (
          // RSS 이미지는 도메인이 제각각이라 next/image 대신 img 사용
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.imageUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <span className="text-sm text-gray-400">{source.label}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap gap-1.5">
          <span className={`${badge} ${source.badge}`}>{source.label}</span>
          {article.categoryName ? (
            <span className={`${badge} bg-gray-100 text-gray-700`}>
              {article.categoryName}
            </span>
          ) : (
            <span className={`${badge} bg-gray-50 text-gray-400`}>미분류</span>
          )}
        </div>

        <h2 className="break-keep text-base font-semibold leading-snug text-gray-900">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            title={article.originalTitle}
            className="rounded-sm hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            {article.titleKo}
          </a>
        </h2>

        <p className="line-clamp-4 break-keep text-sm leading-relaxed text-gray-600">
          {article.summaryKo}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3">
          <time
            dateTime={article.publishedAt.toISOString()}
            className="text-xs text-gray-500"
          >
            {formatPublishedAt(article.publishedAt, now)}
          </time>
          {article.notionPageId && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              ✓ 저장됨
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function NewsCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex animate-pulse flex-col overflow-hidden rounded-xl border border-gray-200 bg-white"
    >
      <div className="aspect-[16/9] bg-gray-100" />
      <div className="flex flex-col gap-3 p-5">
        <div className="flex gap-1.5">
          <div className="h-5 w-20 rounded-full bg-gray-200" />
          <div className="h-5 w-16 rounded-full bg-gray-200" />
        </div>
        <div className="h-5 w-4/5 rounded bg-gray-200" />
        <div className="space-y-2">
          <div className="h-3.5 rounded bg-gray-100" />
          <div className="h-3.5 rounded bg-gray-100" />
          <div className="h-3.5 w-2/3 rounded bg-gray-100" />
        </div>
        <div className="mt-2 h-3 w-20 rounded bg-gray-100" />
      </div>
    </div>
  );
}
