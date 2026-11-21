import type { Metadata } from "next";
import SignInModal from "./SignInModal";

export const metadata: Metadata = {
  title: "로그인 | AI 뉴스 수집기",
};

export default function SignInPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-6 dark:bg-black">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          AI 뉴스 수집기
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          계속하려면 로그인하세요.
        </p>
      </div>
      <SignInModal />
    </main>
  );
}
