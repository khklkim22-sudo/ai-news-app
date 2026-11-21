"use client";

import { SignOutButton, UserButton } from "@clerk/nextjs";

export default function Header() {
  return (
    <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-6 dark:border-zinc-800 dark:bg-zinc-950">
      <span className="font-semibold text-zinc-900 dark:text-zinc-50">
        AI 뉴스 수집기
      </span>
      <div className="flex items-center gap-3">
        <UserButton />
        <SignOutButton redirectUrl="/sign-in">
          <button
            type="button"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            로그아웃
          </button>
        </SignOutButton>
      </div>
    </header>
  );
}
