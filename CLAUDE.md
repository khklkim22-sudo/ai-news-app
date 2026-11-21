# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 프로젝트

개인용 AI 뉴스 수집기. RSS(TechCrunch AI, The Verge AI)로 해외 AI 뉴스를 수동 수집 → Claude로 한국어 제목·요약·카테고리 분류 → 카드 UI로 표시 → 선택한 기사를 Notion에 저장. **요구사항·데이터 모델·API·구현 순서의 기준 문서는 `PRD.md`** 이며, 기능 작업 전 해당 섹션을 먼저 확인한다. **화면·컴포넌트 작업 시 스타일 기준은 `ui.md`** (색상·타이포·Tailwind 클래스·컴포넌트 구조·상태 화면)이며, UI 코드를 작성하기 전에 반드시 확인하고 따른다. 현재 상태: create-next-app 스캐폴드 + 의존성 설치만 완료, 앱 코드 미작성 (PRD 12장 구현 순서대로 진행).

## 명령어

```bash
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드 (타입 체크 포함)
npm run lint     # ESLint (flat config, eslint-config-next)
npx drizzle-kit generate   # schema.ts → 마이그레이션 생성
npx drizzle-kit migrate    # Neon에 마이그레이션 적용
```

테스트 프레임워크는 아직 설정되지 않았다.

## 버전 관련 주의 (학습 데이터와 다름)

- **Next.js 16**: `middleware.ts`는 deprecated → **`src/proxy.ts`** 를 쓰고 export 함수명도 `proxy`. PRD 9장의 `middleware.ts`는 이 파일로 대체한다 (Clerk 전체 보호도 여기서). 관련 문서: `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md`.
- `next.config.ts`에 `cacheComponents: true`가 켜져 있다. 요청 시점 데이터(DB 조회, `auth()` 등)를 쓰는 서버 컴포넌트는 캐싱/Suspense 규칙을 따라야 하므로 `node_modules/next/dist/docs/`에서 확인 후 작성한다.
- Tailwind CSS v4 (설정 파일 없음, `globals.css`의 `@import "tailwindcss"` 방식), Turbopack 사용.
- Zod v4, `@clerk/nextjs` v7, `@anthropic-ai/sdk` v1 — API가 이전 버전과 다를 수 있으니 `node_modules`의 타입 정의를 확인한다.

## 아키텍처 (PRD 기준 설계)

- 경로 별칭 `@/*` → `src/*`.
- **인증**: Clerk가 `/sign-in`을 제외한 모든 페이지·API를 차단. 단일 사용자라 데이터에 userId 컬럼 없음.
- **DB**: Neon Postgres + Drizzle (`src/db/schema.ts`, `src/db/index.ts`, 루트 `drizzle.config.ts`). 테이블은 `categories`, `articles` 두 개. `articles.url` unique로 중복 수집 방지, `articles.categoryId`는 `ON DELETE SET NULL`(null = "미분류"), `articles.notionPageId` null이 아니면 "저장됨".
- **뉴스 가져오기 (`POST /api/news/fetch`)**: 두 피드 병렬 수집(`lib/rss.ts`) → 정규화 → DB에 있는 URL 제외 → 기사별 Claude 호출(`lib/claude.ts`, 동시성 3~5 제한, 실패해도 나머지 계속) → 저장 후 추가/실패 건수 반환.
- **Claude 호출**: 모델 `claude-opus-5-5`. 현재 DB의 카테고리 이름·설명을 프롬프트에 넣고 구조화 출력(JSON 스키마)으로 `{ titleKo, summaryKo, categoryName }`을 받는다. 카테고리 변경은 다음 수집부터만 반영(재분류 없음).
- **Notion 저장 (`POST /api/articles/[id]/notion`)**: Notion REST API를 직접 쓰지 않고, 서버에서 `@notionhq/notion-mcp-server`를 stdio 자식 프로세스로 띄워 `@modelcontextprotocol/sdk` 클라이언트로 페이지 생성 도구를 호출한다(`lib/notion-mcp.ts`, 클라이언트/프로세스는 모듈 싱글턴으로 재사용). 이 때문에 서버리스 배포와 맞지 않으며 v1은 로컬 실행 전제. 이 라우트는 Node.js 런타임이어야 한다.

## 환경변수 (`.env.local`)

`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `ANTHROPIC_API_KEY`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`. `drizzle.config.ts`는 Next 밖에서 실행되므로 `dotenv`로 `.env.local`을 직접 로드해야 한다.
