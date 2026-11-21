# PRD: AI 뉴스 수집기 (AI News Collector)

| 항목 | 내용 |
|---|---|
| 문서 버전 | v1.0 |
| 작성일 | 2026-11-21 |
| 상태 | 기획 확정 (구현 전) |
| 사용 대상 | 개인 (1인 사용) |

---

## 1. 개요

### 1.1 배경
해외 AI 뉴스는 양이 많고 영어로 되어 있어 빠르게 훑어보기 어렵다. 필요할 때 버튼 한 번으로 주요 해외 AI 뉴스를 모아 한국어로 요약해 보고, 중요한 기사는 Notion에 쌓아두고 싶다.

### 1.2 목표
- RSS로 해외 AI 뉴스를 **필요할 때마다** 수집한다.
- Claude AI가 뉴스를 **한국어로 번역·요약**하고 **카테고리를 자동 분류**한다.
- 요약 뉴스를 **카드 형태**로 보여주고, 카테고리별로 골라 볼 수 있다.
- 선택한 뉴스를 **Notion에 저장**할 수 있다.

### 1.3 범위 밖 (v1에서 하지 않음)
- 여러 사용자 지원 (사용자별 카테고리·Notion 연결)
- 자동 주기 수집 (스케줄러) — 수동 버튼으로만 수집
- 카테고리 변경 시 기존 기사 자동 재분류
- 뉴스 검색, 즐겨찾기, 알림
- 서버리스(Vercel 등) 배포 — 우선 로컬 실행

---

## 2. 사용자 및 사용 시나리오

**사용자:** 앱 소유자 1명. Clerk 로그인은 외부인 접근을 막는 용도.

**대표 시나리오**
1. 앱을 실행하고 로그인한다.
2. '뉴스 가져오기' 버튼을 누른다.
3. 새로 수집된 뉴스가 한국어 제목·요약과 함께 카드로 표시된다.
4. 관심 있는 카테고리 탭을 눌러 해당 뉴스만 본다.
5. 중요한 뉴스 카드에서 'Notion 저장'을 누른다 → 카드에 "저장됨" 표시.
6. 필요하면 카테고리 관리 화면에서 카테고리를 추가·수정·삭제한다.

---

## 3. 기능 요구사항

### F1. 로그인
- 앱 실행 시 로그인 화면을 먼저 보여준다 (Clerk).
- 로그인하지 않은 상태에서는 모든 페이지와 API 접근을 차단하고 로그인 화면으로 보낸다.
- 헤더에 로그아웃 버튼을 둔다.

### F2. 뉴스 가져오기
- '뉴스 가져오기' 버튼을 누르면 아래 RSS 피드에서 뉴스를 수집한다.

| 출처 | RSS URL |
|---|---|
| TechCrunch AI | https://techcrunch.com/category/artificial-intelligence/feed/ |
| The Verge AI | https://www.theverge.com/rss/ai-artificial-intelligence/index.xml |

- 이미 저장된 기사(URL 기준)는 제외하고 **새 기사만** 처리한다.
- 수집 중에는 버튼을 비활성화하고 진행 상태를 표시한다.
- 완료 후 결과를 알려준다 (예: "새 뉴스 12건 추가, 실패 1건").
- 한 기사 처리에 실패해도 나머지는 계속 처리한다.

### F3. 번역·요약·자동 분류 (Claude AI)
- 새 기사마다 Claude API를 호출해 아래 결과를 받는다.
  - 한국어 제목
  - 한국어 요약 (3~4문장)
  - 카테고리 (현재 등록된 카테고리 중 하나)
- 분류 기준으로 각 카테고리의 이름과 설명을 Claude에 함께 전달한다.
- 응답은 구조화 출력(JSON 스키마)으로 받아 형식 오류를 막는다.
- 동시 호출 수를 제한한다 (3~5개).

### F4. 뉴스 카드 목록
- 뉴스를 카드 그리드로 최신순으로 보여준다.
- 카드 구성: 대표 이미지, 출처 배지, 카테고리 배지, 한국어 제목, 한국어 요약, 발행일, 원문 링크, 'Notion 저장' 버튼

### F5. 카테고리 필터
- 상단 카테고리 탭으로 해당 카테고리 뉴스만 볼 수 있다.
- "전체" 탭과 "미분류" 탭을 제공한다.

### F6. 카테고리 관리
- 별도 화면(`/categories`)에서 카테고리를 추가, 수정(이름·설명), 삭제할 수 있다.
- 카테고리 이름은 중복될 수 없다.
- 카테고리를 삭제하면 해당 뉴스는 "미분류"가 된다.
- 변경된 카테고리는 **다음 뉴스 가져오기부터** 분류에 반영된다.
- 기본 카테고리 (초기값, 변경 가능): 모델/연구, 제품/서비스, 투자/비즈니스, 정책/규제, 기타

### F7. Notion 저장
- 카드의 'Notion 저장' 버튼을 누르면 지정한 Notion 데이터베이스에 페이지를 만든다.
- 저장 내용
  - 속성: 제목(한국어), 원문 URL, 출처, 카테고리, 발행일
  - 본문: 한국어 요약
- 저장에 성공하면 카드에 "저장됨"을 표시하고 버튼을 비활성화해 중복 저장을 막는다.
- 실패하면 오류 메시지를 보여주고 다시 시도할 수 있게 한다.

---

## 4. 기술 스택

| 역할 | 선택 |
|---|---|
| 프레임워크 | Next.js (App Router, TypeScript) + Tailwind CSS |
| 로그인 | Clerk (`@clerk/nextjs`, 미들웨어로 전체 보호) |
| 데이터베이스 | Neon (Postgres) + Drizzle ORM (`drizzle-kit` 마이그레이션) |
| RSS 파싱 | `rss-parser` |
| 번역·요약·분류 | Claude API (`@anthropic-ai/sdk`, 모델 `claude-opus-5-5`) |
| Notion 저장 | Notion MCP 서버 (`@notionhq/notion-mcp-server`) + MCP 클라이언트 (`@modelcontextprotocol/sdk`, stdio) |

**Notion MCP 연동 방식:** Next.js 서버에서 공식 Notion MCP 서버를 프로세스로 실행하고, MCP 클라이언트로 페이지 생성 도구를 호출한다. 인증은 Notion 통합(Integration) 토큰을 사용한다.
> 주의: 이 방식은 서버리스(Vercel 등) 환경과 잘 맞지 않는다. 배포할 때 연동 방식을 다시 검토한다.

---

## 5. 데이터 모델

### categories
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | serial (PK) | |
| name | text, unique | 카테고리 이름 |
| description | text | 분류 기준 설명 (Claude 프롬프트에 사용) |
| createdAt | timestamp | |

### articles
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | serial (PK) | |
| source | text | `techcrunch` / `theverge` |
| url | text, unique | 원문 URL (중복 수집 방지) |
| originalTitle | text | 원문 제목 |
| titleKo | text | 한국어 제목 |
| summaryKo | text | 한국어 요약 |
| categoryId | integer, FK, nullable | null이면 "미분류" (카테고리 삭제 시 null) |
| publishedAt | timestamp | 발행일 |
| imageUrl | text, nullable | 대표 이미지 |
| notionPageId | text, nullable | null이면 Notion 미저장 |
| createdAt | timestamp | |

---

## 6. 처리 흐름

### 6.1 뉴스 가져오기
1. 두 RSS 피드를 동시에 수집한다.
2. 항목을 정규화한다 (제목, 링크, 본문 발췌, 발행일, 이미지).
3. DB에 있는 URL은 제외한다.
4. 현재 카테고리 목록을 넣어 기사별로 Claude를 호출한다 → `{ titleKo, summaryKo, categoryName }`
5. 결과를 DB에 저장하고 처리 건수를 돌려준다.
6. 화면의 카드 목록을 새로 고친다.

### 6.2 Notion 저장
1. 기사 ID로 DB에서 기사를 조회한다.
2. MCP 클라이언트로 Notion MCP 서버에 연결한다 (프로세스 재사용).
3. 페이지 생성 도구를 호출한다 (대상: `NOTION_DATABASE_ID`).
4. 받은 페이지 ID를 `articles.notionPageId`에 저장한다.

---

## 7. 화면 구성

| 경로 | 화면 | 주요 요소 |
|---|---|---|
| `/sign-in` | 로그인 | Clerk 로그인 폼 |
| `/` | 뉴스 목록 | 헤더(뉴스 가져오기, 카테고리 관리 링크, 로그아웃), 카테고리 탭, 뉴스 카드 그리드 |
| `/categories` | 카테고리 관리 | 카테고리 목록, 추가 폼, 수정·삭제 버튼 |

## 8. API

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/news/fetch` | RSS 수집 + 번역·요약·분류 + 저장 |
| GET | `/api/articles?category=` | 뉴스 목록 (카테고리 필터) |
| POST | `/api/articles/[id]/notion` | Notion 저장 |
| GET / POST | `/api/categories` | 카테고리 목록 / 추가 |
| PATCH / DELETE | `/api/categories/[id]` | 카테고리 수정 / 삭제 |

---

## 9. 프로젝트 구조 (예상)

```
src/
  app/
    (auth)/sign-in/[[...sign-in]]/page.tsx
    page.tsx
    categories/page.tsx
    api/news/fetch/route.ts
    api/articles/route.ts
    api/articles/[id]/notion/route.ts
    api/categories/route.ts
    api/categories/[id]/route.ts
  components/
    NewsCard.tsx
    CategoryTabs.tsx
    FetchButton.tsx
  db/
    schema.ts
    index.ts
  lib/
    rss.ts
    claude.ts
    notion-mcp.ts
  middleware.ts
drizzle.config.ts
```

## 10. 환경변수 (.env.local)

| 이름 | 설명 |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk 공개 키 |
| `CLERK_SECRET_KEY` | Clerk 비밀 키 |
| `DATABASE_URL` | Neon 연결 주소 |
| `ANTHROPIC_API_KEY` | Claude API 키 |
| `NOTION_TOKEN` | Notion 통합 토큰 |
| `NOTION_DATABASE_ID` | 뉴스를 저장할 Notion 데이터베이스 ID |

## 11. 사전 준비
1. Clerk 애플리케이션 생성 → 키 발급
2. Neon 프로젝트 생성 → 연결 주소 확인
3. Anthropic API 키 발급
4. Notion 통합 생성 → 토큰 발급
5. Notion에 저장용 데이터베이스 생성 (속성: 제목, URL, 출처, 카테고리, 발행일) → 통합에 공유

---

## 12. 구현 순서
1. Next.js 프로젝트 생성 + Clerk 로그인·미들웨어
2. Neon 연결 + Drizzle 스키마·마이그레이션 + 기본 카테고리 입력
3. RSS 수집 → DB 저장 (Claude 없이 먼저 확인)
4. Claude 번역·요약·분류 연결
5. 뉴스 카드 UI + 카테고리 필터
6. 카테고리 관리 화면
7. Notion MCP 저장

## 13. 완료 기준 (검증)
- [ ] 로그아웃 상태로 `/`에 접속하면 로그인 화면으로 이동한다.
- [ ] '뉴스 가져오기'를 누르면 한국어 제목·요약·카테고리가 붙은 카드가 생긴다.
- [ ] 다시 누르면 중복 없이 새 기사만 추가된다 (새 기사가 없으면 0건).
- [ ] 카테고리 탭을 누르면 해당 카테고리 뉴스만 보인다.
- [ ] 카테고리를 추가·수정·삭제하면 탭과 배지에 반영되고, 삭제된 카테고리의 뉴스는 "미분류"가 된다.
- [ ] 'Notion 저장'을 누르면 Notion 데이터베이스에 페이지가 생기고 카드에 "저장됨"이 표시된다.

## 14. 향후 고려 사항
- "미분류 뉴스 다시 분류" 버튼
- 배포 환경 결정 및 Notion 연동 방식 재검토 (서버리스면 원격 MCP 또는 Notion API)
- RSS 소스 추가·관리 화면
- 자동 주기 수집
