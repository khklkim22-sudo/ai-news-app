"use client";

import { SignInButton, useAuth, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

// 로그인 화면에 들어오면 Clerk 로그인 모달을 자동으로 띄운다.
// 모달을 닫았을 때는 버튼으로 다시 열 수 있다.
export default function SignInModal() {
  const { isLoaded, isSignedIn } = useAuth();
  const clerk = useClerk();
  const router = useRouter();
  const opened = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      router.replace("/");
      return;
    }
    if (!opened.current) {
      opened.current = true;
      clerk.openSignIn({ forceRedirectUrl: "/" });
    }
  }, [isLoaded, isSignedIn, clerk, router]);

  return (
    <SignInButton mode="modal" forceRedirectUrl="/">
      <button
        type="button"
        disabled={!isLoaded}
        className="h-11 rounded-full bg-zinc-900 px-6 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        로그인
      </button>
    </SignInButton>
  );
}
