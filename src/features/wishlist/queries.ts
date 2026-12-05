import "server-only";
import { toDbDate } from "@/lib/calendar";
import { decimalToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { getCoupleContext } from "@/features/couple-planning/queries";
import type { WishScope } from "@/features/wishlist/schemas";

// Leitura da lista de desejos (feature 021). Todo acesso parte do usuário autenticado: o dono é a
// pessoa (individual) ou o casal dela (getCoupleContext), nunca um id vindo do cliente.

/** Desejo como a tela o mostra (individual ou do casal). */
export type WishItem = {
  id: string;
  name: string;
  amountCents: number;
  url: string | null;
  /** Categoria do desejo, herdada pelo gasto criado a partir dele (feature 022, FR-022 e FR-024) */
  categoryId: string;
  /** Nome da categoria como está no banco (traduzido na tela por categoryDisplayName) */
  categoryName: string;
  /** Há gasto criado a partir dele no planejamento do mês atual do mesmo dono (FR-033) */
  plannedThisMonth: boolean;
};

type WishRow = {
  id: string;
  name: string;
  amount: { toString(): string };
  url: string | null;
  categoryId: string;
  category: { name: string };
};

function toWishItems(rows: WishRow[], plannedIds: Set<string>): WishItem[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    amountCents: decimalToCents(row.amount),
    url: row.url,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    plannedThisMonth: plannedIds.has(row.id),
  }));
}

const WISH_SELECT = {
  id: true,
  name: true,
  amount: true,
  url: true,
  categoryId: true,
  category: { select: { name: true } },
} as const;

/**
 * Desejos do dono, do mais recente ao mais antigo, com o selo do mês (`month` = "YYYY-MM-01").
 * Com `scope = "couple"`, devolve `null` quando o usuário não tem casal ativo (FR-008, FR-029).
 */
export async function getWishes(
  userId: string,
  scope: WishScope,
  month: string,
): Promise<WishItem[] | null> {
  const monthDate = toDbDate(month);

  if (scope === "individual") {
    const [rows, origins] = await Promise.all([
      prisma.wish.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: WISH_SELECT,
      }),
      prisma.expense.findMany({
        where: { userId, month: monthDate, wishId: { not: null } },
        select: { wishId: true },
      }),
    ]);
    return toWishItems(rows, new Set(origins.map((origin) => origin.wishId as string)));
  }

  const couple = await getCoupleContext(userId);
  if (!couple) return null;
  const [rows, origins] = await Promise.all([
    prisma.coupleWish.findMany({
      where: { coupleId: couple.coupleId },
      orderBy: { createdAt: "desc" },
      select: WISH_SELECT,
    }),
    prisma.coupleExpense.findMany({
      where: {
        couplePlanning: { coupleId: couple.coupleId, month: monthDate },
        coupleWishId: { not: null },
      },
      select: { coupleWishId: true },
    }),
  ]);
  return toWishItems(rows, new Set(origins.map((origin) => origin.coupleWishId as string)));
}
