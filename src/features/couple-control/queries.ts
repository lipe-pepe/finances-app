import "server-only";
import { getCoupleContext, getCouplePlanningPeople } from "@/features/couple-planning/queries";
import { getCategoryOptions, type CategoryOption } from "@/features/planning/categories";
import { fromDbDate, getMonthRange, toDbDate } from "@/lib/calendar";
import { getCoupleLimits } from "@/lib/couple-limits";
import { toSplitPeople } from "@/lib/couple-split-rule";
import { getCoupleSplitRule } from "@/features/couple-settings/split-rule";
import {
  getCouplePartPercentages,
  type CoupleControlExpense,
  type CoupleControlPerson,
} from "@/lib/couple-control";
import { decimalToCents } from "@/lib/money";
import { sumCents } from "@/lib/planning";
import { toPlanningMonth } from "@/lib/planning-month";
import type { PartCents, PartPercentages } from "@/lib/present-parts";
import { prisma } from "@/lib/prisma";

// Dados do Controle do casal (feature 016). Toda consulta parte do `userId` autenticado: resolve
// o casal dele e só então lê os dados dos dois membros (Princípio V).

export type CoupleControlData =
  | { status: "unplanned" }
  | {
      status: "open";
      /** Dia de hoje no fuso da aplicação, "YYYY-MM-DD" */
      today: string;
      categories: CategoryOption[];
      /** O usuário logado primeiro */
      people: [CoupleControlPerson, CoupleControlPerson];
      /** Gastos do casal no mês de `today`, mais recentes primeiro */
      expenses: CoupleControlExpense[];
      /** Limite de todo o Momento Presente do casal: gastos essenciais + livres planejados */
      presentLimitCents: number;
      partLimitCents: PartCents;
      /** Porcentagem de cada parte sobre `presentLimitCents` (somam 100, ou 0 e 0) */
      partPercentages: PartPercentages;
    };

/**
 * Dados do Controle do casal para o mês de `today`. Sem casal → null; sem planejamento do casal
 * confirmado no mês → `unplanned`; senão os gastos dos dois membros e os limites por parte. Os
 * gastos individuais nunca entram (FR-008); as metas não entram nos limites.
 */
export async function getCoupleControlData(
  userId: string,
  today: string,
): Promise<CoupleControlData | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;

  const month = toPlanningMonth(today);
  const planning = await prisma.couplePlanning.findUnique({
    where: { coupleId_month: { coupleId: context.coupleId, month: toDbDate(month) } },
    select: { confirmedAt: true, expenses: { select: { group: true, amount: true } } },
  });
  if (!planning || planning.confirmedAt == null) return { status: "unplanned" };

  const { first, last } = getMonthRange(month);
  const [people, categories, incomeRows, rows, rule] = await Promise.all([
    getCouplePlanningPeople(userId),
    getCategoryOptions(),
    prisma.income.findMany({
      where: { userId: { in: context.memberIds }, month: toDbDate(month) },
      select: { userId: true, amount: true },
    }),
    prisma.coupleActualExpense.findMany({
      where: { coupleId: context.coupleId, spentOn: { gte: toDbDate(first), lte: toDbDate(last) } },
      include: { category: true },
      orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
    }),
    getCoupleSplitRule(context.coupleId, month),
  ]);
  if (!people) return null;

  const plannedOf = (group: "essentials" | "free") =>
    sumCents(
      planning.expenses.filter((row) => row.group === group).map((row) => decimalToCents(row.amount)),
    );
  const partLimitCents: PartCents = { essentials: plannedOf("essentials"), free: plannedOf("free") };
  const presentLimitCents = partLimitCents.essentials + partLimitCents.free;

  // Mesma conta da aba Casal da Home (getCoupleHomeMonth), na ordem convidou/aceitou (feature 017),
  // com a divisão do casal no mês (feature 020)
  const incomeOf = (memberId: string) =>
    sumCents(incomeRows.filter((row) => row.userId === memberId).map((row) => decimalToCents(row.amount)));
  const [firstId] = context.memberIds;
  const limits = getCoupleLimits({
    ...toSplitPeople(rule, context.memberIds, incomeOf),
    plannedCents: presentLimitCents,
  });

  return {
    status: "open",
    today,
    categories,
    people: people.map(({ userId: id, firstName, color, isMe }): CoupleControlPerson => {
      const share = id === firstId ? limits.first : limits.second;
      return { userId: id, firstName, color, isMe, percent: share.percent, limitCents: share.limitCents };
    }) as [CoupleControlPerson, CoupleControlPerson],
    expenses: rows.map((row) => ({
      id: row.id,
      name: row.name,
      amountCents: decimalToCents(row.amount),
      categoryId: row.categoryId,
      categoryName: row.category.name,
      spentOn: fromDbDate(row.spentOn),
      part: row.part,
      source: "couple" as const,
      paidByUserId: row.userId,
    })),
    presentLimitCents,
    partLimitCents,
    partPercentages: getCouplePartPercentages(partLimitCents),
  };
}
