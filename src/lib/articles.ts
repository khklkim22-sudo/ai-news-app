import { asc, desc, eq, isNull } from "drizzle-orm";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { articles, categories } from "@/db/schema";

/** 카테고리 필터 값: 전체 / 미분류 / 특정 카테고리 id */
export type CategoryFilter = "all" | "none" | number;

/** `?category=` 쿼리 값을 필터로 변환한다. 알 수 없는 값은 "전체"로 취급. */
export function parseCategoryFilter(
  value: string | string[] | undefined,
): CategoryFilter {
  const v = Array.isArray(value) ? value[0] : value;
  if (v === "none") return "none";
  const id = Number(v);
  return Number.isInteger(id) && id > 0 ? id : "all";
}

/** 로그인 확인 (로그아웃 상태면 /sign-in으로 리다이렉트). 요청 시점에만 실행된다. */
async function requireSignedIn() {
  await auth.protect();
}

export async function getCategories() {
  await requireSignedIn();
  return db.select().from(categories).orderBy(asc(categories.createdAt));
}

/**
 * 기사 목록을 카테고리 이름과 함께 최신 발행순으로 가져온다.
 * 상대 시간 표시용으로 조회 시각(`fetchedAt`)도 함께 반환한다.
 */
export async function getArticles(filter: CategoryFilter) {
  await requireSignedIn();
  const items = await queryArticles(filter);
  return { items, fetchedAt: Date.now() };
}

function queryArticles(filter: CategoryFilter) {
  const where =
    filter === "all"
      ? undefined
      : filter === "none"
        ? isNull(articles.categoryId)
        : eq(articles.categoryId, filter);

  return db
    .select({
      id: articles.id,
      source: articles.source,
      url: articles.url,
      originalTitle: articles.originalTitle,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      imageUrl: articles.imageUrl,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(where)
    .orderBy(desc(articles.publishedAt), desc(articles.id));
}

export type ArticleListItem = Awaited<ReturnType<typeof queryArticles>>[number];
