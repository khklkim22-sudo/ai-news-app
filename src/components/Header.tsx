"use client";

import { useCallback, useState } from "react";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import FetchButton, {
  FetchNoticeBar,
  type FetchNotice,
} from "@/components/dashboard/FetchButton";

export default function Header() {
  const [notice, setNotice] = useState<FetchNotice | null>(null);
  const closeNotice = useCallback(() => setNotice(null), []);

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <h1 className="text-lg font-bold text-gray-900">AI 뉴스 수집기</h1>
        <div className="flex items-center gap-2">
          <FetchButton onResult={setNotice} />
          <UserButton />
          <SignOutButton redirectUrl="/sign-in">
            <button
              type="button"
              className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              로그아웃
            </button>
          </SignOutButton>
        </div>
      </div>
      {notice && (
        <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
          <FetchNoticeBar notice={notice} onClose={closeNotice} />
        </div>
      )}
    </header>
  );
}
