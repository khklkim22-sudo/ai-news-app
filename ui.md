# UI 가이드: AI 뉴스 수집기

이 문서는 화면을 만들 때 따르는 UI 기준이다. 기능 요구사항은 `PRD.md`(3장 F4~F7, 7장 화면 구성)를 따르고, 여기서는 **어떻게 보이는가**만 정한다.

- 스타일: Tailwind CSS v4 유틸리티 클래스만 사용한다. 별도 CSS 파일이나 UI 라이브러리는 쓰지 않는다.
- 방향: 깔끔하고 읽기 편하게. 흰 바탕, 회색 계열 텍스트, 포인트 색은 하나(인디고)만 쓴다. 장식(그라디언트, 큰 그림자, 애니메이션)은 넣지 않는다.
- v1은 라이트 모드만 지원한다. 다크 모드는 범위 밖이다.

---

## 1. 디자인 토큰

### 1.1 색상

| 용도 | 클래스 |
|---|---|
| 페이지 배경 | `bg-gray-50` |
| 카드·헤더 배경 | `bg-white` |
| 테두리 | `border-gray-200` (호버 시 `border-gray-300`) |
| 본문 텍스트 | `text-gray-900` |
| 보조 텍스트 (요약) | `text-gray-600` |
| 메타 텍스트 (날짜, 출처) | `text-gray-500` |
| 포인트 (주요 버튼, 선택된 탭) | `bg-indigo-600` / `text-indigo-600`, 호버 `bg-indigo-700` |
| 성공 (저장됨) | `text-emerald-700 bg-emerald-50` |
| 오류 | `text-red-700 bg-red-50 border-red-200` |

출처 배지 색은 출처마다 고정한다.

| 출처 | 배지 클래스 |
|---|---|
| TechCrunch | `bg-green-50 text-green-700` |
| The Verge | `bg-violet-50 text-violet-700` |

카테고리 배지는 색을 구분하지 않고 `bg-gray-100 text-gray-700`로 통일한다. 카테고리는 사용자가 마음대로 추가하므로 색을 따로 정하면 관리가 어려워진다.

### 1.2 타이포그래피

- 글꼴: 한글이 고르게 보이도록 시스템 한글 글꼴을 쓴다. `globals.css`의 `body { font-family: Arial ... }`를 지우고 `--font-sans`를 아래처럼 바꾼다.
  ```css
  --font-sans: var(--font-geist-sans), "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
  ```
- 한국어 본문은 줄간격을 넉넉하게 둔다 (`leading-relaxed`). 단어 중간에서 줄이 바뀌지 않도록 본문에 `break-keep`을 붙인다.

| 요소 | 클래스 |
|---|---|
| 앱 이름 (헤더) | `text-lg font-bold` |
| 페이지 제목 | `text-2xl font-bold` |
| 카드 제목 | `text-base font-semibold leading-snug` |
| 카드 요약 | `text-sm leading-relaxed text-gray-600` |
| 메타·배지 | `text-xs` |

### 1.3 간격·모양

- 콘텐츠 최대 폭: `max-w-6xl mx-auto px-4 sm:px-6`
- 모서리: 카드 `rounded-xl`, 버튼·입력 `rounded-lg`, 배지·탭 `rounded-full`
- 그림자: 카드에만 `shadow-sm`, 호버 시 `shadow-md`. 다른 곳에는 그림자를 쓰지 않는다.
- 세로 간격: 섹션 사이 `space-y-6`, 카드 그리드 `gap-6`

---

## 2. 화면 구조 (메인 대시보드 `/`)

```
┌──────────────────────────────────────────────────────────────┐
│ AI 뉴스 수집기          [카테고리 관리] [뉴스 가져오기] [로그아웃] │  ← 헤더
├──────────────────────────────────────────────────────────────┤
│ (전체) (모델/연구) (제품/서비스) (투자/비즈니스) ... (미분류) [+ 추가] │  ← 카테고리 바
│                                                              │
│ ┌────────┐ ┌────────┐ ┌────────┐                             │
│ │ 이미지  │ │ 이미지  │ │ 이미지  │                             │  ← 뉴스 카드 그리드
│ │ 배지    │ │ 배지    │ │ 배지    │                             │
│ │ 제목    │ │ 제목    │ │ 제목    │                             │
│ │ 요약    │ │ 요약    │ │ 요약    │                             │
│ │ 날짜 저장│ │ 날짜 저장│ │ 날짜 저장│                             │
│ └────────┘ └────────┘ └────────┘                             │
└──────────────────────────────────────────────────────────────┘
```

페이지 뼈대:

```tsx
<div className="min-h-full bg-gray-50">
  <Header />
  <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <CategoryBar />
    <NewsGrid />
  </main>
</div>
```

---

## 3. 컴포넌트

### 3.1 헤더

화면 위에 붙어 있고, 스크롤해도 유지된다.

```tsx
<header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur">
  <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
    <h1 className="text-lg font-bold text-gray-900">AI 뉴스 수집기</h1>
    <div className="flex items-center gap-2">
      {/* 카테고리 관리: 보조 버튼, 뉴스 가져오기: 주요 버튼, 로그아웃: Clerk UserButton 또는 텍스트 버튼 */}
    </div>
  </div>
</header>
```

- '뉴스 가져오기'만 주요 버튼(인디고)이다. 한 화면에 주요 버튼은 하나만 둔다.
- 수집 중에는 버튼을 비활성화하고 문구를 "가져오는 중…"으로 바꾸며 왼쪽에 스피너를 붙인다.
- 수집이 끝나면 헤더 아래에 결과 알림(5.2)을 띄운다. 예: "새 뉴스 12건 추가, 실패 1건"

### 3.2 버튼

| 종류 | 클래스 |
|---|---|
| 주요 | `inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50` |
| 보조 | `inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50` |
| 텍스트 | `rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900` |
| 위험 (삭제) | 보조 버튼에서 `text-red-600 hover:bg-red-50` |

모든 버튼은 키보드 포커스가 보이도록 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600`을 붙인다.

스피너: `<span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />`

### 3.3 카테고리 바

뉴스 카드 목록 바로 위에 둔다. 순서는 **전체 → 등록된 카테고리(생성순) → 미분류 → [+ 추가] 버튼**이다.

```tsx
<nav aria-label="카테고리" className="flex flex-wrap items-center gap-2">
  {/* 탭들 */}
  <button className="...추가 버튼">+ 카테고리 추가</button>
</nav>
```

**탭**

| 상태 | 클래스 |
|---|---|
| 기본 | `rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm text-gray-700 hover:border-gray-300 hover:bg-gray-50` |
| 선택됨 | `rounded-full border border-indigo-600 bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white` |

- 선택된 탭에는 `aria-current="page"`를 붙인다.
- 선택한 카테고리는 URL 쿼리로 유지한다 (`/?category=3`, 미분류는 `/?category=none`). 새로고침해도 필터가 남는다.
- 탭 이름 옆에 기사 수를 작게 붙일 수 있다: `<span className="ml-1 text-xs opacity-70">12</span>`

**카테고리 추가 버튼**

탭 줄의 맨 끝에 놓고, 탭과 모양을 맞추되 점선 테두리로 구분한다.

```
rounded-full border border-dashed border-gray-300 px-4 py-1.5 text-sm text-gray-500
hover:border-indigo-400 hover:text-indigo-600
```

- 누르면 그 자리에서 작은 팝오버 폼(5.1)이 열린다. 입력: 이름(필수), 설명(선택, Claude 분류 기준).
- 추가하면 탭 목록 끝(미분류 앞)에 바로 나타난다.
- 이름이 중복이면 입력칸 아래에 "이미 있는 카테고리입니다"를 표시한다.
- 수정·삭제는 여기서 하지 않고 `/categories` 화면에서만 한다.

### 3.4 뉴스 카드 그리드

```tsx
<ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
  {articles.map((a) => <li key={a.id}><NewsCard article={a} /></li>)}
</ul>
```

| 화면 폭 | 열 수 |
|---|---|
| ~639px | 1 |
| 640px~ (`sm`) | 2 |
| 1024px~ (`lg`) | 3 |

### 3.5 뉴스 카드

카드는 위에서 아래로 **이미지 → 배지 → 제목 → 요약 → 하단(날짜 · 원문 · 저장)** 순서다. 같은 줄의 카드 높이가 맞도록 `h-full flex flex-col`을 쓰고 하단을 `mt-auto`로 내린다.

```tsx
<article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:border-gray-300 hover:shadow-md">
  {/* 이미지 */}
  <div className="aspect-[16/9] bg-gray-100">
    <img src={imageUrl} alt="" className="size-full object-cover" loading="lazy" />
  </div>

  <div className="flex flex-1 flex-col gap-3 p-5">
    {/* 배지 */}
    <div className="flex flex-wrap gap-1.5">
      <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">TechCrunch</span>
      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">모델/연구</span>
    </div>

    {/* 제목: 원문 링크 */}
    <h2 className="break-keep text-base font-semibold leading-snug text-gray-900">
      <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600">
        {titleKo}
      </a>
    </h2>

    {/* 요약 */}
    <p className="line-clamp-4 break-keep text-sm leading-relaxed text-gray-600">{summaryKo}</p>

    {/* 하단 */}
    <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3">
      <time dateTime={publishedAt} className="text-xs text-gray-500">2026.11.21</time>
      {/* Notion 저장 버튼 */}
    </div>
  </div>
</article>
```

- **이미지가 없으면** 회색 상자(`bg-gray-100`) 가운데에 출처 이름을 `text-sm text-gray-400`로 표시한다. 카드 높이가 들쭉날쭉하지 않도록 이미지 영역은 항상 둔다.
- **제목**은 원문 링크다(새 탭). 원문 제목(`originalTitle`)은 `title` 속성으로 넣어 마우스를 올리면 보이게 한다.
- **요약**은 4줄까지 보이고 나머지는 말줄임 처리한다 (`line-clamp-4`).
- **날짜**는 `YYYY.MM.DD` 형식, 하루 이내면 "3시간 전"처럼 상대 시간으로 표시한다.
- **카테고리 없음(null)** 이면 배지에 "미분류"를 `bg-gray-50 text-gray-400`로 표시한다.

**Notion 저장 버튼 상태** (작은 버튼: `px-3 py-1.5 text-xs`)

| 상태 | 모양 |
|---|---|
| 저장 전 | 보조 버튼, 문구 "Notion 저장" |
| 저장 중 | 비활성, 스피너 + "저장 중…" |
| 저장됨 | 버튼 대신 배지 `rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700`, 문구 "✓ 저장됨" |
| 실패 | 보조 버튼 "다시 시도", 카드 하단에 `text-xs text-red-600` 오류 문구 |

---

## 4. 상태 화면

| 상황 | 표시 |
|---|---|
| 처음 사용 (기사 0건) | 그리드 자리에 빈 상태 박스: "아직 수집한 뉴스가 없습니다." + 설명 "오른쪽 위 '뉴스 가져오기'를 눌러 시작하세요." |
| 필터 결과 0건 | "이 카테고리에 해당하는 뉴스가 없습니다." |
| 로딩 | 카드와 같은 크기의 스켈레톤 카드 6개 (`animate-pulse`, 회색 블록) |

빈 상태 박스:

```
rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center
제목: text-base font-medium text-gray-900 / 설명: mt-1 text-sm text-gray-500
```

---

## 5. 공통 요소

### 5.1 입력 폼 (카테고리 추가 팝오버, `/categories` 화면 공용)

- 라벨: `text-sm font-medium text-gray-700`, 입력과 `space-y-1.5`
- 입력: `w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`
- 오류: 입력 테두리 `border-red-400`, 아래 `text-xs text-red-600`
- 팝오버 상자: `absolute z-20 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-4 shadow-lg` — 그림자 예외는 팝오버뿐이다.
- 버튼 순서: 오른쪽 정렬, [취소(텍스트)] [추가(주요)]. Enter로 제출, Esc로 닫기.

### 5.2 알림 (결과 메시지)

헤더 아래 콘텐츠 맨 위에 띠 형태로 표시하고, 5초 뒤 자동으로 사라지며 닫기(×) 버튼을 둔다.

| 종류 | 클래스 |
|---|---|
| 성공 | `rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800` |
| 일부 실패·오류 | `rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800` |

알림 요소에는 `role="status"`(성공) 또는 `role="alert"`(오류)를 붙인다.

---

## 6. 다른 화면

- **`/categories` 카테고리 관리**: 같은 헤더 사용. 페이지 제목 "카테고리 관리" 아래에 흰 카드(`rounded-xl border bg-white`) 하나를 두고, 그 안에 카테고리를 한 줄씩 나열한다(이름 `font-medium`, 설명 `text-sm text-gray-500`, 오른쪽에 [수정] [삭제]). 목록 위에 추가 폼. 삭제 전에는 "이 카테고리의 뉴스는 미분류가 됩니다"라고 확인을 받는다.
- **`/sign-in` 로그인**: 화면 가운데에 앱 이름과 Clerk 로그인 폼만 둔다. 배경 `bg-gray-50`.

---

## 7. 접근성 체크리스트

- 아이콘만 있는 버튼에는 `aria-label`을 붙인다.
- 장식용 이미지(카드 썸네일)는 `alt=""`.
- 텍스트 대비는 `text-gray-500` 이상(흰 배경 기준)만 쓴다. `text-gray-400`은 플레이스홀더와 비활성 표시에만 쓴다.
- 모든 조작은 키보드(Tab, Enter, Esc)로 할 수 있어야 한다.
