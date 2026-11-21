import { auth } from "@clerk/nextjs/server";
import { fetchAndStoreNews } from "@/lib/news-fetch";

export async function POST() {
  // proxy.ts에서도 막지만, API는 한 번 더 확인한다
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  try {
    return Response.json(await fetchAndStoreNews());
  } catch (e) {
    console.error("[api/news/fetch]", e);
    return Response.json(
      { error: "뉴스를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
