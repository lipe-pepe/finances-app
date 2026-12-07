import "server-only";
import { toDbDate } from "@/lib/calendar";
import { decimalToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { getCoupleContext } from "@/features/couple-planning/queries";
import type { ListKind, ListScope } from "@/features/lists/schemas";

// Leitura das listas (features 021 e 023). Todo acesso parte do usuário autenticado: o dono é a
// pessoa (individual) ou o casal dela (getCoupleContext), nunca um id vindo do cliente.

/** Item como a tela o mostra (individual ou do casal). */
export type ListItem = {
  id: string;
  kind: ListKind;
  name: string;
  /** Nas metas, o valor total */
  amountCents: number;
  /** Sempre nulo nas metas */
  url: string | null;
  /** Nulo só em metas "Sem categoria" */
  categoryId: string | null;
  /** Nome da categoria como está no banco (traduzido na tela por categoryDisplayName) */
  categoryName: string | null;
  /** Há gasto ou meta criados a partir dele no planejamento do mês atual do mesmo dono */
  plannedThisMonth: boolean;
};

export type ListItemsByKind = Record<ListKind, ListItem[]>;

/** Listas vazias (telas sem dados do dono). */
export const EMPTY_LIST_ITEMS: ListItemsByKind = { pending: [], wish: [], goal: [] };

type ListItemRow = {
  id: string;
  kind: ListKind;
  name: string;
  amount: { toString(): string };
  url: string | null;
  categoryId: string | null;
  category: { name: string } | null;
};

function groupByKind(rows: ListItemRow[], plannedIds: Set<string | null>): ListItemsByKind {
  const lists: ListItemsByKind = { pending: [], wish: [], goal: [] };
  for (const row of rows) {
    lists[row.kind].push({
      id: row.id,
      kind: row.kind,
      name: row.name,
      amountCents: decimalToCents(row.amount),
      url: row.url,
      categoryId: row.categoryId,
      categoryName: row.category?.name ?? null,
      plannedThisMonth: plannedIds.has(row.id),
    });
  }
  return lists;
}

const LIST_ITEM_SELECT = {
  id: true,
  kind: true,
  name: true,
  amount: true,
  url: true,
  categoryId: true,
  category: { select: { name: true } },
} as const;

/**
 * Itens do dono por lista, do mais recente ao mais antigo, com o selo do mês (`month` =
 * "YYYY-MM-01"), que vem das origens nos gastos e nas metas. Com `scope = "couple"`, devolve `null`
 * quando o usuário não tem casal ativo.
 */
export async function getListItems(
  userId: string,
  scope: ListScope,
  month: string,
): Promise<ListItemsByKind | null> {
  const monthDate = toDbDate(month);

  if (scope === "individual") {
    const [rows, expenses, goals] = await Promise.all([
      prisma.listItem.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: LIST_ITEM_SELECT,
      }),
      prisma.expense.findMany({
        where: { userId, month: monthDate, listItemId: { not: null } },
        select: { listItemId: true },
      }),
      prisma.goal.findMany({
        where: { userId, month: monthDate, listItemId: { not: null } },
        select: { listItemId: true },
      }),
    ]);
    return groupByKind(rows, new Set([...expenses, ...goals].map((origin) => origin.listItemId)));
  }

  const couple = await getCoupleContext(userId);
  if (!couple) return null;
  const planned = {
    couplePlanning: { coupleId: couple.coupleId, month: monthDate },
    coupleListItemId: { not: null },
  };
  const [rows, expenses, goals] = await Promise.all([
    prisma.coupleListItem.findMany({
      where: { coupleId: couple.coupleId },
      orderBy: { createdAt: "desc" },
      select: LIST_ITEM_SELECT,
    }),
    prisma.coupleExpense.findMany({ where: planned, select: { coupleListItemId: true } }),
    prisma.coupleGoal.findMany({ where: planned, select: { coupleListItemId: true } }),
  ]);
  return groupByKind(
    rows,
    new Set([...expenses, ...goals].map((origin) => origin.coupleListItemId)),
  );
}
