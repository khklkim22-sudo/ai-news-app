import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Category } from "@/db/schema";
import type { FeedItem } from "@/lib/rss";

const MODEL = "claude-opus-5-5";
const MAX_TOKENS = 2000;

export type CategoryInput = Pick<Category, "name" | "description">;

export type ArticleAnalysis = {
  titleKo: string;
  summaryKo: string;
  /** 분류할 카테고리가 없으면 null */
  categoryName: string | null;
};

// ANTHROPIC_API_KEY를 읽는다. 모듈 싱글턴으로 재사용.
const client = new Anthropic();

/**
 * 기사 한 건을 Claude로 한국어 번역·요약하고, 주어진 카테고리 중 하나로 분류한다.
 * 거절되거나 응답을 해석하지 못하면 예외를 던진다 (호출한 쪽에서 실패로 집계).
 */
export async function analyzeArticle(
  item: FeedItem,
  categories: readonly CategoryInput[],
): Promise<ArticleAnalysis> {
  const names = categories.map((c) => c.name);
  const format = betaZodOutputFormat(buildSchema(names));

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    output_config: { effort: "low", format },
    // 안전 분류기가 거절하면 서버가 다른 모델로 자동 재시도한다
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      {
        type: "text",
        text: buildSystemPrompt(categories),
        // 한 번의 수집 동안 system 프롬프트는 같으므로 캐시한다
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: buildUserPrompt(item) }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error(`Claude가 처리를 거절했습니다 (${response.stop_details?.category ?? "unknown"})`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Claude 응답이 max_tokens에서 잘렸습니다");
  }
  // 스키마를 동적으로 만들어 SDK가 타입을 좁히지 못하므로 명시한다
  const parsed = response.parsed_output as AnalysisOutput | null;
  if (!parsed) {
    throw new Error("Claude 응답을 해석하지 못했습니다");
  }

  return {
    titleKo: parsed.titleKo.trim(),
    summaryKo: parsed.summaryKo.trim(),
    categoryName: parsed.categoryName ?? null,
  };
}

type AnalysisOutput = { titleKo: string; summaryKo: string; categoryName?: string };

/** 카테고리가 있으면 이름 목록을 enum으로 강제하고, 없으면 분류 필드를 뺀다. */
function buildSchema(names: string[]): z.ZodType<AnalysisOutput> {
  const base = z.object({
    titleKo: z.string().describe("자연스러운 한국어로 옮긴 기사 제목"),
    summaryKo: z.string().describe("기사 내용을 한국어 3~4문장으로 요약한 글"),
  });
  if (names.length === 0) return base;
  return base.extend({
    categoryName: z
      .enum(names as [string, ...string[]])
      .describe("기사에 가장 잘 맞는 카테고리 이름 (목록 중 하나)"),
  });
}

function buildSystemPrompt(categories: readonly CategoryInput[]): string {
  const lines = [
    "당신은 해외 AI 뉴스를 한국 독자에게 전하는 편집자입니다.",
    "기사 하나의 원문 제목과 본문 발췌를 받으면 아래 작업을 합니다.",
    "",
    "1. 제목 번역 (titleKo)",
    "- 원문 제목의 뜻을 살려 자연스러운 한국어 뉴스 제목으로 옮깁니다. 직역투를 피합니다.",
    "- 회사·제품·모델·인물 이름은 원어 표기를 그대로 씁니다 (예: OpenAI, GPT-5, Gemini).",
    "",
    "2. 요약 (summaryKo)",
    "- 발췌에 있는 사실만으로 한국어 3~4문장 요약을 씁니다. 발췌에 없는 내용을 지어내지 않습니다.",
    "- 누가, 무엇을, 왜 중요한지가 드러나게 씁니다. 평서문(~했다, ~이다)으로 씁니다.",
    "- 발췌가 짧으면 아는 사실만으로 짧게 씁니다.",
  ];

  if (categories.length > 0) {
    lines.push(
      "",
      "3. 카테고리 분류 (categoryName)",
      "- 아래 카테고리 중 기사의 핵심 주제에 가장 잘 맞는 하나를 이름 그대로 고릅니다.",
      "- 여러 개가 걸치면 기사가 가장 비중 있게 다루는 쪽을 고릅니다.",
      "",
      "카테고리 목록:",
      ...categories.map((c) =>
        c.description.trim() ? `- ${c.name}: ${c.description.trim()}` : `- ${c.name}`,
      ),
    );
  }

  return lines.join("\n");
}

function buildUserPrompt(item: FeedItem): string {
  return [
    `출처: ${item.source}`,
    `원문 제목: ${item.title}`,
    `본문 발췌: ${item.excerpt || "(없음)"}`,
    `URL: ${item.url}`,
  ].join("\n");
}
