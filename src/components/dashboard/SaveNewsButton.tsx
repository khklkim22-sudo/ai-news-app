"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

type State = "idle" | "saving" | "saved" | "error";

/** 뉴스 카드 하단의 '뉴스 저장' 버튼 → Notion 저장 후 '저장됨' 배지로 바뀐다 (ui.md 3.5) */
export default function SaveNewsButton({
  articleId,
  saved,
}: {
  articleId: number;
  saved: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState<State>(saved ? "saved" : "idle");
  const [error, setError] = useState<string | null>(null);

  if (saved || state === "saved") {
    return (
      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
        ✓ 저장됨
      </span>
    );
  }

  async function handleClick() {
    if (state === "saving") return;
    setState("saving");
    setError(null);
    try {
      const res = await fetch(`/api/articles/${articleId}/notion`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Notion에 저장하지 못했습니다.");
        setState("error");
        return;
      }
      setState("saved");
      // 서버 데이터(notionPageId)와 맞춘다
      router.refresh();
    } catch {
      setError("서버에 연결하지 못했습니다. 네트워크를 확인해 주세요.");
      setState("error");
    }
  }

  const saving = state === "saving";

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={saving}
        className={`inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
      >
        {saving && (
          <span
            aria-hidden
            className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {saving ? "저장 중…" : state === "error" ? "다시 시도" : "뉴스 저장"}
      </button>
      {error && (
        <p role="alert" className="text-right text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
