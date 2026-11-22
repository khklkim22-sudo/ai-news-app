"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FetchNewsResult } from "@/lib/news-fetch";

export type FetchNotice = { kind: "success" | "error"; message: string };

const SOURCE_LABELS: Record<string, string> = {
  techcrunch: "TechCrunch",
  theverge: "The Verge",
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

export default function FetchButton({
  onResult,
}: {
  onResult: (notice: FetchNotice) => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const busy = loading || refreshing;

  async function handleClick() {
    setLoading(true);
    try {
      const res = await fetch("/api/news/fetch", { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body) {
        onResult({
          kind: "error",
          message: body?.error ?? "뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.",
        });
        return;
      }
      onResult(toNotice(body as FetchNewsResult));
      startTransition(() => router.refresh());
    } catch {
      onResult({ kind: "error", message: "서버에 연결하지 못했습니다. 네트워크를 확인해 주세요." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={`inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
    >
      {busy && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {busy ? "가져오는 중…" : "뉴스 가져오기"}
    </button>
  );
}

function toNotice({ added, failed, feedErrors, noCategories }: FetchNewsResult): FetchNotice {
  const parts = [added > 0 ? `새 뉴스 ${added}건 추가` : "새 뉴스가 없습니다"];
  if (failed > 0) parts.push(`실패 ${failed}건`);
  let message = parts.join(", ");
  if (feedErrors.length > 0) {
    const names = feedErrors.map((e) => SOURCE_LABELS[e.source] ?? e.source).join(", ");
    message += ` · ${names} 피드를 가져오지 못했습니다`;
  }
  if (noCategories) {
    message += " · 등록된 카테고리가 없어 분류하지 못했습니다. 카테고리를 추가하면 다음 수집부터 분류됩니다";
  }
  return {
    kind: failed > 0 || feedErrors.length > 0 || noCategories ? "error" : "success",
    message,
  };
}

const NOTICE_DURATION_MS = 5_000;

/** 헤더 아래 결과 알림 띠. 5초 뒤 자동으로 닫힌다. */
export function FetchNoticeBar({
  notice,
  onClose,
}: {
  notice: FetchNotice;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, NOTICE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [notice, onClose]);

  const success = notice.kind === "success";
  return (
    <div
      role={success ? "status" : "alert"}
      className={`flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
        success
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      <p>{notice.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="알림 닫기"
        className={`-m-1 rounded p-1 leading-none opacity-70 hover:opacity-100 ${focusRing}`}
      >
        ×
      </button>
    </div>
  );
}
