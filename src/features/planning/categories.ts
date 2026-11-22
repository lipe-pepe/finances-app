import "server-only";
import { prisma } from "@/lib/prisma";

// Opções de categoria dos seletores. Fica fora de queries.ts para que o planejamento do casal e o
// individual possam importá-las sem formar um ciclo de imports (feature 015).

export type CategoryOption = { id: string; name: string };

/** Categorias globais em ordem alfabética (pt-BR), para os seletores de categoria. */
export async function getCategoryOptions(): Promise<CategoryOption[]> {
  const rows = await prisma.category.findMany({ select: { id: true, name: true } });
  return rows.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
