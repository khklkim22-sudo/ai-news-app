# AI 뉴스 수집기 (AI News Collector)

해외 AI 뉴스를 RSS로 모아 Claude가 한국어 제목·요약·카테고리를 붙여 주는 개인용 대시보드입니다. 마음에 드는 기사는 버튼 하나로 Notion 데이터베이스에 저장할 수 있습니다.

## 주요 기능

- **로그인**: Clerk 로그인 화면을 뺀 모든 페이지와 API를 보호합니다(단일 사용자용).
- **뉴스 가져오기**: TechCrunch AI와 The Verge AI 피드에서 지난 24시간 기사를 수동으로 수집합니다. 이미 저장된 URL은 건너뜁니다.
- **번역·요약·자동 분류**: 새 기사마다 Claude(`claude-opus-5-5`)가 한국어 제목, 요약, 카테고리를 만듭니다. 한 기사가 실패해도 나머지는 계속 처리합니다.
- **뉴스 카드 목록**: `/dashboard`에 최신순 카드로 보여 주고, 카테고리로 거를 수 있습니다.
- **카테고리 추가**: 카테고리 바의 `+ 카테고리 추가`로 새 카테고리를 만듭니다. 새 카테고리는 다음 수집부터 적용됩니다(기존 기사는 다시 분류하지 않음).
- **Notion 저장**: 카드의 `뉴스 저장` 버튼을 누르면 기사가 Notion 데이터베이스에 페이지로 저장됩니다.

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| 프레임워크 | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| 스타일 | Tailwind CSS v4 |
| 인증 | Clerk (`@clerk/nextjs` v7) |
| DB | Neon Postgres + Drizzle ORM |
| AI | Anthropic SDK (`@anthropic-ai/sdk`) |
| RSS | `rss-parser` |
| Notion | `@notionhq/notion-mcp-server` + `@modelcontextprotocol/sdk` |
| 검증 | Zod v4 |

## 시작하기

### 1. 사전 준비

1. [Clerk](https://clerk.com) 애플리케이션을 만들고 키를 발급받습니다.
2. [Neon](https://neon.tech) 프로젝트를 만들고 연결 주소를 확인합니다.
3. [Anthropic](https://console.anthropic.com) API 키를 발급받습니다.
4. [Notion 통합](https://www.notion.so/my-integrations)을 만들고 토큰을 발급받습니다.
5. 저장용 Notion 데이터베이스를 만들고 통합에 공유합니다. 속성 이름과 유형은 아래와 같아야 합니다(`src/lib/notion-save.ts`의 `PROP`).

   | 속성 | 유형 |
   |---|---|
   | 제목 | 제목(title) |
   | 요약 | 텍스트 |
   | 출처 | 파일과 미디어 |
   | 날짜 | 날짜 |
   | 카테고리 | 선택(select) |

### 2. 설치

```bash
npm install
```

### 3. 환경변수

프로젝트 루트에 `.env.local`을 만듭니다(`.env*`는 git에 올라가지 않습니다).

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
DATABASE_URL=
ANTHROPIC_API_KEY=
NOTION_TOKEN=
NOTION_DATABASE_ID=
```

`NOTION_DATABASE_ID`에는 데이터베이스 URL을 그대로 넣어도 됩니다. 32자리 ID만 뽑아 씁니다.

### 4. 데이터베이스 준비

```bash
npx drizzle-kit migrate              # 테이블 생성
node scripts/seed-categories.mjs     # 기본 카테고리 추가 (여러 번 실행해도 안전)
```

기본 카테고리는 `모델/연구`, `제품/서비스`, `투자/비즈니스`, `정책/규제`, `기타`입니다.

### 5. 실행

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000)에 접속해 로그인한 뒤 `/dashboard`에서 **뉴스 가져오기**를 누릅니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 (타입 체크 포함) |
| `npm run start` | 빌드된 앱 실행 |
| `npm run lint` | ESLint 검사 |
| `npx drizzle-kit generate` | `schema.ts` 변경으로 마이그레이션 생성 |
| `npx drizzle-kit migrate` | Neon에 마이그레이션 적용 |

## GitHub에 올리기 (푸시)

원격 저장소: `https://github.com/khklkim22-sudo/ai-news-app.git` (`origin`, 기본 브랜치 `main`)

작업을 마칠 때마다 아래 순서로 올립니다.

```bash
git status                     # 바뀐 파일 확인
git add .                      # 변경 사항 모두 담기 (.env*는 .gitignore로 제외됨)
git commit -m "변경 내용 요약"   # 커밋
git push                       # origin/main으로 푸시
```

- 올리기 전에 `npm run lint`, `npm run build`로 오류가 없는지 확인하는 것을 권장합니다.
- `.env.local` 같은 비밀 값 파일은 절대 커밋하지 않습니다. `git status`에 보이면 `git add .` 전에 확인하세요.
- 다른 곳에서 먼저 푸시해 거절(rejected)되면 `git pull --rebase` 후 다시 `git push` 합니다.
- 새로 클론한 저장소라면 처음 한 번은 `git push -u origin main`으로 추적 브랜치를 설정합니다.

## 프로젝트 구조

```
src/
├── proxy.ts                         # Clerk 인증 보호 (Next.js 16의 middleware 대체)
├── app/
│   ├── (auth)/sign-in/              # 로그인 화면
│   ├── dashboard/page.tsx           # 뉴스 카드 목록
│   └── api/
│       ├── news/fetch/route.ts      # POST: 뉴스 수집
│       ├── categories/route.ts      # POST: 카테고리 추가
│       └── articles/[id]/notion/route.ts  # POST: Notion 저장
├── components/                      # Header, dashboard 카드·버튼·카테고리 바
├── db/                              # Drizzle 스키마와 연결
└── lib/
    ├── rss.ts                       # 피드 수집·정규화
    ├── news-fetch.ts                # 수집 → 중복 제외 → Claude → 저장
    ├── claude.ts                    # 한국어 제목·요약·카테고리 생성
    ├── concurrency.ts               # Claude 호출 동시성 제한
    ├── notion-mcp.ts                # Notion MCP 서버 클라이언트 (싱글턴)
    └── notion-save.ts               # Notion 페이지 생성
drizzle/                             # 마이그레이션 파일
scripts/seed-categories.mjs          # 기본 카테고리 시드
```

## 데이터 모델

- **categories**: 카테고리 이름(고유)과 설명. Claude가 분류할 때 이 이름과 설명을 참고합니다.
- **articles**: 수집한 기사. `url`이 고유해서 같은 기사는 다시 저장되지 않습니다. 카테고리가 삭제되면 `categoryId`는 null("미분류")이 되고, `notionPageId`가 있으면 "저장됨"으로 표시됩니다.

## 참고

- **로컬 실행 전제**: Notion 저장은 서버에서 Notion MCP 서버를 자식 프로세스(stdio)로 띄워 호출합니다. 그래서 Vercel 같은 서버리스 환경에서는 동작하지 않습니다.
- 자세한 요구사항은 [`PRD.md`](./PRD.md), UI 스타일 기준은 [`ui.md`](./ui.md)를 참고하세요.
