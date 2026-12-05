import "server-only";
import { cache } from "react";
import { OTHER_CATEGORY_NAME } from "@/lib/category-style";
import { prisma } from "@/lib/prisma";

/** Verifica se a categoria existe na lista global cadastrada pelo administrador. */
export async function categoryExists(categoryId: string): Promise<boolean> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  return category !== null;
}

export const MISSING_CATEGORY_MESSAGE = "validation.categoryMissing";

/**
 * Id da categoria "Outros", usada no gasto criado a partir de um desejo (feature 021, research R4).
 * `null` se a categoria não existir no banco. Memorizada por requisição.
 */
export const getOtherCategoryId = cache(async (): Promise<string | null> => {
  const category = await prisma.category.findUnique({
    where: { name: OTHER_CATEGORY_NAME },
    select: { id: true },
  });
  return category?.id ?? null;
});
