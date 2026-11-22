import { auth } from "@clerk/nextjs/server";
import { NotionApiError } from "@/lib/notion-mcp";
import { saveArticleToNotion } from "@/lib/notion-save";

// Notion MCP 서버를 자식 프로세스로 띄우므로 Node.js 런타임이어야 한다.
// (Node.js가 기본 런타임이고, cacheComponents 사용 시 `runtime` 설정은 쓸 수 없다)

export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/articles/[id]/notion">,
) {
  // proxy.ts에서도 막지만, API는 한 번 더 확인한다
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: "잘못된 기사 ID입니다." }, { status: 400 });
  }

  try {
    const result = await saveArticleToNotion(id);
    if (result.status === "not_found") {
      return Response.json({ error: "기사를 찾을 수 없습니다." }, { status: 404 });
    }
    return Response.json({ notionPageId: result.notionPageId });
  } catch (e) {
    console.error("[api/articles/notion]", e);
    const message =
      e instanceof NotionApiError && (e.code === "object_not_found" || e.code === "unauthorized")
        ? "Notion 데이터베이스에 접근할 수 없습니다. 통합 연결을 확인해 주세요."
        : "Notion에 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.";
    return Response.json({ error: message }, { status: 502 });
  }
}
