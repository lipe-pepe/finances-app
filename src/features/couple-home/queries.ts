import "server-only";
import { getCoupleContext, getCouplePlanningPeople } from "@/features/couple-planning/queries";
import type { HomeMonthStatus } from "@/features/home/queries";
import { fromDbDate, getMonthRange, toDbDate } from "@/lib/calendar";
import { getCoupleLimits } from "@/lib/couple-limits";
import { toSplitPeople } from "@/lib/couple-split-rule";
import { getCoupleSplitRule } from "@/features/couple-settings/split-rule";
import { decimalToCents } from "@/lib/money";
import { isClosedMonth, toPlanningMonth } from "@/lib/planning-month";
import { sumCents } from "@/lib/planning";
import type { PresentPart } from "@/lib/present-parts";
import { prisma } from "@/lib/prisma";
import type { UserColor } from "@/lib/user-color";

// Dados da aba Casal da Home (feature 014). Toda consulta parte do `userId` autenticado: resolve
// o casal dele e só então lê os dados dos dois membros (Princípio V).

/** Pessoa do casal no painel do mês. */
export type CoupleHomePerson = {
  userId: string;
  /** Só o primeiro nome (a cor nunca aparece sozinha) */
  firstName: string;
  color: UserColor;
  isMe: boolean;
  /** Porcentagem inteira do limite do casal; as duas somam 100 */
  percent: number;
  limitCents: number;
};

/** Gasto do casal reduzido ao que o painel precisa: sem nome nem categoria (FR-012). */
export type CoupleHomeExpense = {
  userId: string;
  amountCents: number;
  /** Dia do gasto, "YYYY-MM-DD" */
  spentOn: string;
  part: PresentPart;
};

export type CoupleHomeMonthData = {
  /** "YYYY-MM-01" */
  month: string;
  status: HomeMonthStatus;
  /** O usuário logado primeiro */
  people: [CoupleHomePerson, CoupleHomePerson];
  /** Limite de Juntos: gastos essenciais e livres do planejamento do casal (sem as metas) */
  togetherLimitCents: number;
  expenses: CoupleHomeExpense[];
  /**
   * Falta o planejamento individual do usuário (feature 015, FR-016): só no mês atual, com o casal
   * confirmado e o individual do usuário sem confirmação. Cada membro vê o próprio aviso.
   */
  personalPlanningPending: boolean;
};

/** Primeiro dia e último do mês, como datas do banco. */
function monthBounds(month: string): { gte: Date; lte: Date } {
  const { first, last } = getMonthRange(month);
  return { gte: toDbDate(first), lte: toDbDate(last) };
}

/**
 * Painel do mês do casal, ou null sem casal. Sem planejamento confirmado no mês, os limites vêm
 * zerados e `expenses` vem vazio; o estado do mês segue a regra da Home individual.
 */
export async function getCoupleHomeMonthData(
  userId: string,
  month: string,
  today: string,
): Promise<CoupleHomeMonthData | null> {
  const [context, people] = await Promise.all([
    getCoupleContext(userId),
    getCouplePlanningPeople(userId),
  ]);
  if (!context || !people) return null;

  const [planning, incomeRows, personalPlanning, rule] = await Promise.all([
    prisma.couplePlanning.findUnique({
      where: { coupleId_month: { coupleId: context.coupleId, month: toDbDate(month) } },
      select: {
        confirmedAt: true,
        expenses: { select: { amount: true } },
      },
    }),
    prisma.income.findMany({
      where: { userId: { in: context.memberIds }, month: toDbDate(month) },
      select: { userId: true, amount: true },
    }),
    prisma.personalPlanning.findUnique({
      where: { userId_month: { userId, month: toDbDate(month) } },
      select: { confirmedAt: true },
    }),
    getCoupleSplitRule(context.coupleId, month),
  ]);

  const confirmed = planning?.confirmedAt != null;
  const closed = isClosedMonth(month, toPlanningMonth(today));
  const status: HomeMonthStatus = closed
    ? confirmed
      ? "closed"
      : "closedUnplanned"
    : confirmed
      ? "open"
      : "unplanned";

  const incomeOf = (memberId: string) =>
    sumCents(
      incomeRows.filter((row) => row.userId === memberId).map((row) => decimalToCents(row.amount)),
    );
  const plannedCents = confirmed
    ? sumCents((planning?.expenses ?? []).map((row) => decimalToCents(row.amount)))
    : 0;
  // Divisão do casal no mês (feature 020); por padrão, proporcional à renda
  const [firstId] = context.memberIds;
  const limits = getCoupleLimits({ ...toSplitPeople(rule, context.memberIds, incomeOf), plannedCents });

  const expenses: CoupleHomeExpense[] = confirmed
    ? (
        await prisma.coupleActualExpense.findMany({
          where: { coupleId: context.coupleId, spentOn: monthBounds(month) },
          select: { userId: true, amount: true, spentOn: true, part: true },
          orderBy: [{ spentOn: "asc" }, { createdAt: "asc" }],
        })
      ).map((row) => ({
        userId: row.userId,
        amountCents: decimalToCents(row.amount),
        spentOn: fromDbDate(row.spentOn),
        part: row.part,
      }))
    : [];

  const withLimit = people.map((person): CoupleHomePerson => {
    const share = person.userId === firstId ? limits.first : limits.second;
    return {
      userId: person.userId,
      firstName: person.firstName,
      color: person.color,
      isMe: person.isMe,
      percent: share.percent,
      limitCents: share.limitCents,
    };
  }) as [CoupleHomePerson, CoupleHomePerson];

  return {
    month,
    status,
    people: withLimit,
    togetherLimitCents: limits.togetherLimitCents,
    expenses,
    personalPlanningPending: !closed && confirmed && personalPlanning?.confirmedAt == null,
  };
}
