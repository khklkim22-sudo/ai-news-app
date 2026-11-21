import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { articles, type NewArticle } from "@/db/schema";
import { mapWithConcurrency } from "@/lib/concurrency";
import { fetchFeeds, fetchOgImage, type FeedError, type FeedItem } from "@/lib/rss";

const WINDOW_MS = 24 * 60 * 60 * 1000;
const CONCURRENCY = 4;

export type FetchNewsResult = {
  /** 새로 저장한 기사 수 */
  added: number;
  /** 이미 DB에 있어 건너뛴 기사 수 */
  skipped: number;
  /** 처리 중 실패한 기사 수 */
  failed: number;
  /** 가져오지 못한 피드 */
  feedErrors: FeedError[];
};

/** 지난 24시간 RSS 기사를 수집해 새 기사만 저장한다. */
export async function fetchAndStoreNews(): Promise<FetchNewsResult> {
  const since = new Date(Date.now() - WINDOW_MS);
  const { items, errors: feedErrors } = await fetchFeeds(since);
  if (items.length === 0) {
    return { added: 0, skipped: 0, failed: 0, feedErrors };
  }

  const existing = await db
    .select({ url: articles.url })
    .from(articles)
    .where(inArray(articles.url, items.map((it) => it.url)));
  const existingUrls = new Set(existing.map((row) => row.url));
  const newItems = items.filter((it) => !existingUrls.has(it.url));

  const results = await mapWithConcurrency(newItems, CONCURRENCY, async (item) => {
    const row = await toArticleRow(item);
    // 동시에 두 번 눌린 경우 등으로 이미 들어간 URL이면 조용히 건너뛴다
    const inserted = await db
      .insert(articles)
      .values(row)
      .onConflictDoNothing({ target: articles.url })
      .returning({ id: articles.id });
    return inserted.length > 0;
  });

  let added = 0;
  let failed = 0;
  let raced = 0;
  for (const [i, result] of results.entries()) {
    if (result.status === "rejected") {
      failed++;
      console.error(`[news-fetch] 저장 실패: ${newItems[i].url}`, result.reason);
    } else if (result.value) {
      added++;
    } else {
      raced++;
    }
  }

  return {
    added,
    skipped: existingUrls.size + raced,
    failed,
    feedErrors,
  };
}

/**
 * 피드 항목을 DB 행으로 바꾼다.
 * TODO(Claude 연결): 지금은 번역 없이 원문 제목·발췌를 임시로 넣고 카테고리는 미분류(null).
 */
async function toArticleRow(item: FeedItem): Promise<NewArticle> {
  const imageUrl = item.imageUrl ?? (await fetchOgImage(item.url));
  return {
    source: item.source,
    url: item.url,
    originalTitle: item.title,
    titleKo: item.title,
    summaryKo: item.excerpt,
    categoryId: null,
    publishedAt: item.publishedAt,
    imageUrl,
  };
}
