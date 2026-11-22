import { z } from "zod";
import { db } from "@/db";
import { categories, type Category } from "@/db/schema";

export const NAME_MAX = 30;
export const DESCRIPTION_MAX = 200;

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "이름을 입력해 주세요.")
    .max(NAME_MAX, `이름은 ${NAME_MAX}자 이하로 입력해 주세요.`),
  description: z
    .string()
    .trim()
    .max(DESCRIPTION_MAX, `설명은 ${DESCRIPTION_MAX}자 이하로 입력해 주세요.`)
    .optional()
    .default(""),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

/** 카테고리를 추가한다. 같은 이름이 이미 있으면 null을 돌려준다. */
export async function createCategory(input: CategoryInput): Promise<Category | null> {
  const [created] = await db
    .insert(categories)
    .values(input)
    .onConflictDoNothing({ target: categories.name })
    .returning();
  return created ?? null;
}
