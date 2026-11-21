import Parser from "rss-parser";
import type { ArticleSource } from "@/db/schema";

export const FEEDS: { source: ArticleSource; url: string }[] = [
  {
    source: "techcrunch",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
  },
  {
    source: "theverge",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  },
];

/** 피드 형식(RSS/Atom)과 상관없이 맞춘 기사 항목 */
export type FeedItem = {
  source: ArticleSource;
  url: string;
  title: string;
  excerpt: string;
  publishedAt: Date;
  imageUrl: string | null;
};

export type FeedError = { source: ArticleSource; message: string };

// TechCrunch는 rss-parser 기본 User-Agent("rss-parser")를 403으로 막는다.
const USER_AGENT = "ai-news-collector/0.1 (+personal RSS reader)";
const FETCH_TIMEOUT_MS = 15_000;
const EXCERPT_MAX = 600;

type CustomItem = {
  mediaContent?: { $?: { url?: string } }[];
  mediaThumbnail?: { $?: { url?: string } };
};

const parser = new Parser<Record<string, unknown>, CustomItem>({
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["media:thumbnail", "mediaThumbnail"],
    ],
  },
});

/** 모든 피드를 동시에 가져와 `since` 이후 발행된 항목만 돌려준다. 피드 하나가 실패해도 나머지는 반환한다. */
export async function fetchFeeds(
  since: Date,
): Promise<{ items: FeedItem[]; errors: FeedError[] }> {
  const results = await Promise.allSettled(
    FEEDS.map((feed) => fetchFeed(feed.source, feed.url)),
  );

  const items: FeedItem[] = [];
  const errors: FeedError[] = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      items.push(...result.value.filter((it) => it.publishedAt >= since));
    } else {
      errors.push({ source: FEEDS[i].source, message: errorMessage(result.reason) });
    }
  });

  // 같은 URL이 여러 번 나오면 첫 항목만 남긴다
  const seen = new Set<string>();
  return {
    items: items.filter((it) => !seen.has(it.url) && seen.add(it.url)),
    errors,
  };
}

async function fetchFeed(source: ArticleSource, url: string): Promise<FeedItem[]> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const feed = await parser.parseString(await res.text());
  return feed.items.flatMap((item) => {
    const normalized = normalizeItem(source, item);
    return normalized ? [normalized] : [];
  });
}

function normalizeItem(
  source: ArticleSource,
  item: Parser.Item & CustomItem,
): FeedItem | null {
  const url = item.link ? normalizeUrl(item.link) : null;
  const title = item.title ? cleanText(item.title) : "";
  const publishedAt = parseDate(item.isoDate ?? item.pubDate);
  // 링크·제목·발행일이 없는 항목은 버린다
  if (!url || !title || !publishedAt) return null;

  // Atom(The Verge)은 summary가 짧은 발췌, RSS(TechCrunch)는 description → contentSnippet
  const rawExcerpt = item.summary ?? item.contentSnippet ?? "";
  return {
    source,
    url,
    title,
    excerpt: truncate(cleanText(stripHtml(rawExcerpt)), EXCERPT_MAX),
    publishedAt,
    imageUrl: findImage(item),
  };
}

function findImage(item: Parser.Item & CustomItem): string | null {
  const candidates = [
    item.mediaContent?.[0]?.$?.url,
    item.mediaThumbnail?.$?.url,
    item.enclosure?.type?.startsWith("image/") ? item.enclosure.url : undefined,
    item.content?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1],
  ];
  const found = candidates.find((c) => c && /^https?:\/\//.test(decodeEntities(c)));
  return found ? decodeEntities(found) : null;
}

/**
 * 기사 페이지에서 og:image를 찾는다. 피드에 이미지가 없을 때(TechCrunch) 쓴다.
 * 실패하면 null (이미지는 필수가 아니므로 예외를 던지지 않는다).
 */
export async function fetchOgImage(pageUrl: string): Promise<string | null> {
  try {
    const res = await fetch(pageUrl, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const tag = html.match(/<meta[^>]+property=["']og:image["'][^>]*>/i)?.[0];
    const content = tag?.match(/content=["']([^"']+)["']/i)?.[1];
    return content && /^https?:\/\//.test(content) ? decodeEntities(content) : null;
  } catch {
    return null;
  }
}

/** 추적용 쿼리(utm_*)와 해시를 지워 중복 판정을 안정적으로 만든다. */
function normalizeUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    for (const key of [...url.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_")) url.searchParams.delete(key);
    }
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ");
}

function cleanText(text: string): string {
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
};

/** CDATA 안에 남은 HTML 엔티티(&#8230;, &#038; 등)를 풀어준다. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

function errorMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.name === "TimeoutError" ? "응답 시간 초과" : e.message;
  }
  return String(e);
}
