import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// 로그인 화면만 공개, 나머지 모든 페이지·API는 로그인 필요
const isPublicRoute = createRouteMatcher(["/sign-in(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    // 로그아웃 상태면 NEXT_PUBLIC_CLERK_SIGN_IN_URL(/sign-in)로 리다이렉트
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Next 내부 파일과 정적 파일은 제외
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // API 라우트는 항상 실행
    "/(api|trpc)(.*)",
  ],
};
