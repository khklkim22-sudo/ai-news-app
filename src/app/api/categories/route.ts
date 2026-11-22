import { auth } from "@clerk/nextjs/server";
import { categoryInputSchema, createCategory } from "@/lib/categories";

export async function POST(request: Request) {
  // proxy.ts에서도 막지만, API는 한 번 더 확인한다
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = categoryInputSchema.safeParse(body ?? {});
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return Response.json(
      { error: issue?.message ?? "입력값이 올바르지 않습니다.", field: issue?.path[0] },
      { status: 400 },
    );
  }

  try {
    const created = await createCategory(parsed.data);
    if (!created) {
      return Response.json(
        { error: "이미 있는 카테고리입니다.", field: "name" },
        { status: 409 },
      );
    }
    return Response.json(created, { status: 201 });
  } catch (e) {
    console.error("[api/categories]", e);
    return Response.json(
      { error: "카테고리를 추가하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }
}
