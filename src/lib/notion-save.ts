import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { articles, categories, type ArticleSource } from "@/db/schema";
import { callNotionTool } from "@/lib/notion-mcp";

/**
 * Notion 데이터베이스("AI 뉴스 북마크")의 속성 이름.
 * Notion에서 속성 이름을 바꾸면 여기도 같이 바꿔야 한다.
 */
const PROP = {
  title: "제목", // title
  summary: "요약", // rich_text
  source: "출처", // files (출처 이름이 붙은 원문 링크)
  date: "날짜", // date (기사 발행일)
  category: "카테고리", // select
} as const;

const SOURCE_LABEL: Record<ArticleSource, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

// Notion rich_text 한 덩어리 최대 길이
const TEXT_MAX = 2000;

/** URL을 통째로 붙여 넣어도 동작하도록 32자리 데이터베이스 ID만 뽑는다 */
function getDatabaseId(): string {
  const raw = process.env.NOTION_DATABASE_ID ?? "";
  const id = raw.replace(/-/g, "").match(/[0-9a-f]{32}/i)?.[0];
  if (!id) throw new Error("NOTION_DATABASE_ID가 올바르지 않습니다.");
  return id;
}

function text(content: string) {
  return [{ type: "text", text: { content: content.slice(0, TEXT_MAX) } }];
}

export type SaveResult =
  | { status: "not_found" }
  | { status: "saved"; notionPageId: string };

/**
 * 기사를 Notion 데이터베이스에 페이지로 저장하고 notionPageId를 기록한다.
 * 이미 저장된 기사는 Notion을 다시 호출하지 않고 기존 페이지 ID를 돌려준다.
 */
export async function saveArticleToNotion(articleId: number): Promise<SaveResult> {
  const [article] = await db
    .select({
      id: articles.id,
      source: articles.source,
      url: articles.url,
      titleKo: articles.titleKo,
      summaryKo: articles.summaryKo,
      publishedAt: articles.publishedAt,
      notionPageId: articles.notionPageId,
      categoryName: categories.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(eq(articles.id, articleId));

  if (!article) return { status: "not_found" };
  if (article.notionPageId) {
    return { status: "saved", notionPageId: article.notionPageId };
  }

  const sourceLabel = SOURCE_LABEL[article.source];
  // select 옵션 이름에는 쉼표를 쓸 수 없다
  const categoryName = (article.categoryName ?? "미분류").replace(/,/g, " ");

  const page = await callNotionTool<{ id: string }>("API-post-page", {
    parent: { type: "database_id", database_id: getDatabaseId() },
    properties: {
      [PROP.title]: { title: text(article.titleKo) },
      [PROP.summary]: { rich_text: text(article.summaryKo) },
      [PROP.source]: {
        files: [
          { name: sourceLabel, type: "external", external: { url: article.url } },
        ],
      },
      [PROP.date]: { date: { start: article.publishedAt.toISOString() } },
      [PROP.category]: { select: { name: categoryName } },
    },
    // 페이지 본문: 요약 + 원문 링크
    children: [
      { type: "paragraph", paragraph: { rich_text: text(article.summaryKo) } },
      {
        type: "paragraph",
        paragraph: {
          rich_text: [
            { type: "text", text: { content: `원문 (${sourceLabel}): ` } },
            { type: "text", text: { content: article.url, link: { url: article.url } } },
          ],
        },
      },
    ],
  });

  // 동시에 두 번 눌린 경우 먼저 기록된 값을 유지한다
  const [updated] = await db
    .update(articles)
    .set({ notionPageId: page.id })
    .where(and(eq(articles.id, articleId), isNull(articles.notionPageId)))
    .returning({ notionPageId: articles.notionPageId });

  if (updated?.notionPageId) {
    return { status: "saved", notionPageId: updated.notionPageId };
  }
  const [current] = await db
    .select({ notionPageId: articles.notionPageId })
    .from(articles)
    .where(eq(articles.id, articleId));
  return { status: "saved", notionPageId: current?.notionPageId ?? page.id };
}
