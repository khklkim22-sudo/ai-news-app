import { clerkMiddleware } from "@clerk/nextjs/server";

// 로그인 화면만 공개, 나머지 모든 페이지·API는 로그인 필요.
// 실제 데이터 접근 지점(src/lib/articles.ts, API 라우트)에서도 다시 확인한다.
function isPublicPath(pathname: string) {
  return pathname === "/sign-in" || pathname.startsWith("/sign-in/");
}

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicPath(req.nextUrl.pathname)) {
    // 로그아웃 상태면 NEXT_PUBLIC_CLERK_SIGN_IN_URL(/sign-in)로 리다이렉트
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Next 내부 파일과 정적 파일은 제외
    "/((?!_next|[^?]*\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API 라우트는 항상 실행
    "/(api|trpc)(.*)",
  ],
};
