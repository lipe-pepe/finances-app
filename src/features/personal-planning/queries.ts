import "server-only";
import { getCategoryOptions, type CategoryOption } from "@/features/planning/queries";
import {
  type CoupleExpensesLists,
  type CoupleIncomeItem,
} from "@/features/couple-planning/queries";
import { toDbDate } from "@/lib/calendar";
import { decimalToCents } from "@/lib/money";
import { getPersonalReview, type PersonalReview } from "@/lib/personal-review";
import { DEFAULT_ESSENTIAL_PERCENTAGE, sumCents } from "@/lib/planning";
import { getPreviousPlanningMonth } from "@/lib/planning-month";
import type { PlanningStepState } from "@/lib/planning-step";
import { prisma } from "@/lib/prisma";

// Consultas do planejamento individual (feature 015). Toda consulta parte do `userId` autenticado
// e filtra por ele e pelo mês (Princípio V); os valores vêm em centavos inteiros.

export type PersonalPlanningState = PlanningStepState & {
  /** Mês planejado, "YYYY-MM-01" */
  month: string;
  previousMonth: string;
};

/** Carimbos do planejamento individual no mês; tudo falso sem linha. */
export async function getPersonalPlanningState(
  userId: string,
  month: string,
): Promise<PersonalPlanningState> {
  const planning = await prisma.personalPlanning.findUnique({
    where: { userId_month: { userId, month: toDbDate(month) } },
    select: { incomeSavedAt: true, expensesSavedAt: true, confirmedAt: true },
  });
  return {
    month,
    previousMonth: getPreviousPlanningMonth(month),
    incomeSaved: planning?.incomeSavedAt != null,
    expensesSaved: planning?.expensesSavedAt != null,
    confirmed: planning?.confirmedAt != null,
  };
}

export type PersonalIncomeStepData = {
  /** Ganhos do mês, na ordem de criação */
  incomes: CoupleIncomeItem[];
  /** Ganhos do mês anterior, para "Copiar dados anteriores" */
  previousIncomes: CoupleIncomeItem[];
  /** Divisão do mês, ou o padrão de uma conta nova */
  presentPercentage: number;
  freePercentage: number;
};

/** Receita da etapa 1: os ganhos do mês e do anterior mais a divisão (do mês ou o padrão). */
export async function getPersonalIncomeStep(
  userId: string,
  month: string,
): Promise<PersonalIncomeStepData> {
  const monthDate = toDbDate(month);
  const previousDate = toDbDate(getPreviousPlanningMonth(month));
  const [rows, allocation] = await Promise.all([
    prisma.income.findMany({
      where: { userId, month: { in: [monthDate, previousDate] } },
      orderBy: { createdAt: "asc" },
      select: { month: true, name: true, amount: true },
    }),
    prisma.allocation.findUnique({
      where: { userId_month: { userId, month: monthDate } },
      select: { essentialPercentage: true, freePercentage: true },
    }),
  ]);
  const toItem = (row: (typeof rows)[number]): CoupleIncomeItem => ({
    name: row.name,
    amountCents: decimalToCents(row.amount),
  });
  const currentTime = monthDate.getTime();
  return {
    incomes: rows.filter((row) => row.month.getTime() === currentTime).map(toItem),
    previousIncomes: rows.filter((row) => row.month.getTime() !== currentTime).map(toItem),
    presentPercentage: allocation?.essentialPercentage ?? DEFAULT_ESSENTIAL_PERCENTAGE,
    freePercentage: allocation?.freePercentage ?? 0,
  };
}

export type PersonalExpensesStepData = {
  current: CoupleExpensesLists;
  /** Mês anterior, para "Copiar dados anteriores" */
  previous: CoupleExpensesLists;
  categories: CategoryOption[];
};

async function readExpensesLists(userId: string, month: string): Promise<CoupleExpensesLists> {
  const monthDate = toDbDate(month);
  const [expenses, goals] = await Promise.all([
    prisma.expense.findMany({
      where: { userId, month: monthDate },
      orderBy: { createdAt: "asc" },
      select: {
        part: true,
        name: true,
        amount: true,
        categoryId: true,
        category: { select: { name: true } },
        // Item de origem: viaja no rascunho e no "Copiar dados anteriores" (feature 021, R9)
        listItemId: true,
      },
    }),
    prisma.goal.findMany({
      where: { userId, month: monthDate },
      orderBy: { createdAt: "asc" },
      select: {
        name: true,
        amount: true,
        categoryId: true,
        category: { select: { name: true } },
        listItemId: true,
        listItemTotal: true,
      },
    }),
  ]);
  const toExpense = (row: (typeof expenses)[number]) => ({
    name: row.name,
    amountCents: decimalToCents(row.amount),
    categoryId: row.categoryId,
    categoryName: row.category.name,
    listItemId: row.listItemId,
  });
  return {
    essentials: expenses.filter((row) => row.part === "essentials").map(toExpense),
    free: expenses.filter((row) => row.part === "free").map(toExpense),
    goals: goals.map((row) => ({
      name: row.name,
      amountCents: decimalToCents(row.amount),
      categoryId: row.categoryId,
      categoryName: row.category?.name ?? null,
      listItemId: row.listItemId,
      listItemTotalCents: row.listItemTotal ? decimalToCents(row.listItemTotal) : null,
    })),
  };
}

/** Gastos e metas do usuário no mês e no mês anterior, mais as opções de categoria. */
export async function getPersonalExpensesStep(
  userId: string,
  month: string,
): Promise<PersonalExpensesStepData> {
  const [current, previous, categories] = await Promise.all([
    readExpensesLists(userId, month),
    readExpensesLists(userId, getPreviousPlanningMonth(month)),
    getCategoryOptions(),
  ]);
  return { current, previous, categories };
}

export type PersonalReviewData = {
  month: string;
  previousMonth: string;
  revenueCents: number;
  presentPercentage: number;
  freePercentage: number;
  essentialsCents: number;
  freeCents: number;
  goalsCents: number;
  review: PersonalReview;
};

/** Revisão: a receita, a divisão, os totais planejados e os números de `getPersonalReview`. */
export async function getPersonalReviewData(userId: string, month: string): Promise<PersonalReviewData> {
  const [income, lists] = await Promise.all([
    getPersonalIncomeStep(userId, month),
    readExpensesLists(userId, month),
  ]);
  const revenueCents = sumCents(income.incomes.map((item) => item.amountCents));
  const essentialsCents = sumCents(lists.essentials.map((item) => item.amountCents));
  const freeCents = sumCents(lists.free.map((item) => item.amountCents));
  const goalsCents = sumCents(lists.goals.map((item) => item.amountCents));
  return {
    month,
    previousMonth: getPreviousPlanningMonth(month),
    revenueCents,
    presentPercentage: income.presentPercentage,
    freePercentage: income.freePercentage,
    essentialsCents,
    freeCents,
    goalsCents,
    review: getPersonalReview({
      revenueCents,
      presentPercentage: income.presentPercentage,
      freePercentage: income.freePercentage,
      essentialsCents,
      freeCents,
      goalsCents,
    }),
  };
}
