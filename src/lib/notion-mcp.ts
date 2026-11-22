import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

/**
 * Notion MCP 서버(@notionhq/notion-mcp-server)를 stdio 자식 프로세스로 띄우고
 * MCP 클라이언트로 도구를 호출한다. 클라이언트·프로세스는 모듈 싱글턴으로 재사용한다.
 * (자식 프로세스를 쓰므로 Node.js 런타임 + 로컬 실행 전제)
 */

// dev 모드 HMR로 모듈이 다시 로드돼도 프로세스가 늘어나지 않도록 globalThis에 둔다
const globalForMcp = globalThis as unknown as {
  notionMcp?: Promise<Client>;
};

function getClient(): Promise<Client> {
  globalForMcp.notionMcp ??= connect().catch((e) => {
    // 연결 실패는 캐시하지 않는다 → 다음 요청에서 다시 시도
    globalForMcp.notionMcp = undefined;
    throw e;
  });
  return globalForMcp.notionMcp;
}

async function connect(): Promise<Client> {
  const token = process.env.NOTION_TOKEN;
  if (!token) throw new Error("NOTION_TOKEN이 설정되지 않았습니다.");

  const transport = new StdioClientTransport({
    command: process.execPath, // 현재 Node 실행 파일 (npx 없이 직접 실행)
    args: [
      path.join(
        process.cwd(),
        "node_modules/@notionhq/notion-mcp-server/bin/cli.mjs",
      ),
    ],
    // 자식 프로세스에는 기본 환경변수 + Notion 토큰만 넘긴다 (다른 비밀값은 넘기지 않음)
    env: { NOTION_TOKEN: token },
    stderr: "pipe",
  });

  const client = new Client({ name: "ai-news-collector", version: "1.0.0" });
  // 프로세스가 죽으면 싱글턴을 비워 다음 호출에서 새로 띄운다
  client.onclose = () => {
    globalForMcp.notionMcp = undefined;
  };
  await client.connect(transport);
  return client;
}

/** Notion API 오류 응답 (MCP 도구 결과에 JSON으로 담겨 온다) */
export class NotionApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "NotionApiError";
  }
}

/**
 * Notion MCP 도구를 호출하고 결과 JSON을 반환한다.
 * Notion API 오류(`{ object: "error" }`)나 도구 오류는 NotionApiError로 던진다.
 */
export async function callNotionTool<T = unknown>(
  name: string,
  args: Record<string, unknown>,
): Promise<T> {
  const client = await getClient();
  const result = await client.callTool({ name, arguments: args });

  const content = Array.isArray(result.content) ? result.content : [];
  const text = content.find(
    (c): c is { type: "text"; text: string } => c?.type === "text",
  )?.text;

  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  const err = data as
    | { object?: string; code?: string; status?: number; message?: string }
    | undefined;
  if (err?.object === "error") {
    throw new NotionApiError(err.message ?? "Notion API 오류", err.code, err.status);
  }
  if (result.isError || data === undefined) {
    throw new NotionApiError(text || `Notion MCP 도구 호출 실패: ${name}`);
  }
  return data as T;
}
