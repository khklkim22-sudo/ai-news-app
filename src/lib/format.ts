const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * ui.md 3.5: 하루 이내면 상대 시간("3시간 전"), 그 외에는 YYYY.MM.DD (한국 시간 기준).
 * `now`는 요청 시점 값을 받는다.
 */
export function formatPublishedAt(date: Date, now: number): string {
  const diff = now - date.getTime();

  if (diff >= 0 && diff < DAY_MS) {
    const minutes = Math.floor(diff / 60_000);
    if (minutes < 1) return "방금 전";
    if (minutes < 60) return `${minutes}분 전`;
    return `${Math.floor(minutes / 60)}시간 전`;
  }

  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}.${get("month")}.${get("day")}`;
}
