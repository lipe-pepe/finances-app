import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { fromDbDate } from "@/lib/calendar";
import { getCoupleShare } from "@/lib/couple-share";
import { DEFAULT_SPLIT_RULE, toSplitPeople, type CoupleSplitRule } from "@/lib/couple-split-rule";
import { centsToDecimalString, decimalToCents } from "@/lib/money";
import { sumCents } from "@/lib/planning";

// Partes congeladas de "Gastos do Casal" ao desfazer a parceria (feature 020, FR-015a, research R6).

export type ShareSnapshotRow = Prisma.CoupleShareSnapshotCreateManyInput;

/**
 * Calcula, dentro da transação de desfazer, a parte de cada pessoa do casal em todo mês anterior a
 * `currentMonth` cuja etapa Gastos do casal foi salva, com a divisão que valia naquele mês. O mês
 * atual não entra: a linha "Gastos do Casal" some dele em diante.
 */
export async function buildShareSnapshots(
  tx: Prisma.TransactionClient,
  context: { coupleId: string; memberIds: [string, string] },
  currentMonth: Date,
): Promise<ShareSnapshotRow[]> {
  const plannings = await tx.couplePlanning.findMany({
    where: { coupleId: context.coupleId, month: { lt: currentMonth }, expensesSavedAt: { not: null } },
    select: { month: true, expenses: { select: { group: true, amount: true } }, goals: { select: { amount: true } } },
  });
  if (plannings.length === 0) return [];

  const [incomes, settings] = await Promise.all([
    tx.income.findMany({
      where: { userId: { in: context.memberIds }, month: { in: plannings.map((row) => row.month) } },
      select: { userId: true, month: true, amount: true },
    }),
    tx.coupleSplitSetting.findMany({
      where: { coupleId: context.coupleId },
      orderBy: { month: "asc" },
      select: { month: true, mode: true, customUserId: true, customPercent: true },
    }),
  ]);

  return plannings.flatMap((planning) => {
    const month = fromDbDate(planning.month);
    const incomeOf = (userId: string) =>
      sumCents(
        incomes
          .filter((row) => row.userId === userId && fromDbDate(row.month) === month)
          .map((row) => decimalToCents(row.amount)),
      );
    const groupCents = (group: "essentials" | "free") =>
      sumCents(planning.expenses.filter((row) => row.group === group).map((row) => decimalToCents(row.amount)));
    const share = getCoupleShare({
      ...toSplitPeople(ruleOfMonth(settings, month), context.memberIds, incomeOf),
      essentialsCents: groupCents("essentials"),
      freeCents: groupCents("free"),
      goalsCents: sumCents(planning.goals.map((row) => decimalToCents(row.amount))),
    });

    const [firstId, secondId] = context.memberIds;
    return [
      { userId: firstId, ...share.first },
      { userId: secondId, ...share.second },
    ].map((person) => ({
      userId: person.userId,
      month: planning.month,
      coupleId: context.coupleId,
      essentials: centsToDecimalString(person.essentialsCents),
      free: centsToDecimalString(person.freeCents),
      goals: centsToDecimalString(person.goalsCents),
    }));
  });
}

/** Divisão valendo no mês: a última linha com mês <= M (as linhas vêm em ordem crescente). */
function ruleOfMonth(
  settings: { month: Date; mode: CoupleSplitRule["mode"]; customUserId: string | null; customPercent: number | null }[],
  month: string,
): CoupleSplitRule {
  let rule = DEFAULT_SPLIT_RULE;
  for (const row of settings) {
    if (fromDbDate(row.month) > month) break;
    rule = { mode: row.mode, customUserId: row.customUserId, customPercent: row.customPercent };
  }
  return rule;
}
