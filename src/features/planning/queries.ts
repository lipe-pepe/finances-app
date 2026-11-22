import "server-only";
import { prisma } from "@/lib/prisma";
import { decimalToCents } from "@/lib/money";
import { fromDbDate, toDbDate } from "@/lib/calendar";
import { DEFAULT_ESSENTIAL_PERCENTAGE, calculatePlannedCents, sumCents } from "@/lib/planning";
import {
  getPartCents,
  sumByPart,
  toPartPercentages,
  type PartCents,
  type PartPercentages,
  type PresentPart,
} from "@/lib/present-parts";

// Dados da tela de planejamento já convertidos para tipos serializáveis (centavos em number),
// prontos para Server e Client Components.

export type IncomeItem = { id: string; name: string; amountCents: number };
export type CategoryOption = { id: string; name: string };
export type ExpenseItem = {
  id: string;
  name: string;
  amountCents: number;
  categoryId: string;
  categoryName: string;
  /** Parte do Momento Presente (feature 006) */
  part: PresentPart;
};
export type GoalItem = {
  id: string;
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
};

export type PlanningData = {
  /** Mês do planejamento, "YYYY-MM-01" (feature 010) */
  month: string;
  /** O mês tem o planejamento individual confirmado (feature 015, FR-004) */
  hasPlanning: boolean;
  incomes: IncomeItem[];
  expenses: ExpenseItem[];
  goals: GoalItem[];
  categories: CategoryOption[];
  essentialPercentage: number;
  /** Partes do Momento Presente (feature 006); Gastos Essenciais é derivado */
  freePercentage: number;
  revenueCents: number;
  expensesTotalCents: number;
  /** Soma dos gastos planejados por parte (feature 006, FR-013) */
  expensesTotalCentsByPart: PartCents;
  goalsTotalCents: number;
};

/**
 * Lê o planejamento de um usuário num mês ("YYYY-MM-01", feature 010). Toda consulta é filtrada
 * por userId e pelo mês; sem divisão gravada no mês, vale o padrão de uma conta nova.
 */
export async function getPlanningData(userId: string, month: string): Promise<PlanningData> {
  const monthDate = toDbDate(month);
  const [incomeRows, expenseRows, goalRows, categoryRows, allocation, personalPlanning] = await Promise.all([
    prisma.income.findMany({ where: { userId, month: monthDate }, orderBy: { createdAt: "asc" } }),
    prisma.expense.findMany({
      where: { userId, month: monthDate },
      orderBy: { createdAt: "asc" },
      include: { category: true },
    }),
    prisma.goal.findMany({
      where: { userId, month: monthDate },
      orderBy: { createdAt: "asc" },
      include: { category: true },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.allocation.findUnique({ where: { userId_month: { userId, month: monthDate } } }),
    prisma.personalPlanning.findUnique({
      where: { userId_month: { userId, month: monthDate } },
      select: { confirmedAt: true },
    }),
  ]);

  const incomes = incomeRows.map((row) => ({
    id: row.id,
    name: row.name,
    amountCents: decimalToCents(row.amount),
  }));
  const expenses = expenseRows.map((row) => ({
    id: row.id,
    name: row.name,
    amountCents: decimalToCents(row.amount),
    categoryId: row.categoryId,
    categoryName: row.category.name,
    part: row.part,
  }));
  const goals = goalRows.map((row) => ({
    id: row.id,
    name: row.name,
    amountCents: decimalToCents(row.amount),
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
  }));
  // Ordenação final em pt-BR para não depender da collation do banco
  const categories = categoryRows
    .map((row) => ({ id: row.id, name: row.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  return {
    month,
    hasPlanning: personalPlanning?.confirmedAt != null,
    incomes,
    expenses,
    goals,
    categories,
    essentialPercentage: allocation?.essentialPercentage ?? DEFAULT_ESSENTIAL_PERCENTAGE,
    freePercentage: allocation?.freePercentage ?? 0,
    revenueCents: sumCents(incomes.map((income) => income.amountCents)),
    expensesTotalCents: sumCents(expenses.map((expense) => expense.amountCents)),
    expensesTotalCentsByPart: sumByPart(expenses),
    goalsTotalCents: sumCents(goals.map((goal) => goal.amountCents)),
  };
}

/** Receita, divisão e limites de um mês (feature 010): usado pelo Controle e pela Home (009). */
export type MonthLimits = {
  month: string;
  hasPlanning: boolean;
  revenueCents: number;
  /** Porcentagem da Receita destinada ao Momento Presente */
  presentPercentage: number;
  partPercentages: PartPercentages;
  /** Receita × Momento Presente (feature 006, FR-029) */
  presentLimitCents: number;
  /** Receita × porcentagem de cada parte (feature 006, FR-018) */
  partLimitCents: PartCents;
};

/**
 * Limites do mês com o planejamento daquele mês; sem ganho, tudo zerado (FR-008, FR-010).
 * `hasPlanning` é a confirmação do planejamento individual (feature 015); os limites seguem a renda.
 */
export async function getMonthLimits(userId: string, month: string): Promise<MonthLimits> {
  const monthDate = toDbDate(month);
  const [incomeRows, allocation, personalPlanning] = await Promise.all([
    prisma.income.findMany({ where: { userId, month: monthDate }, select: { amount: true } }),
    prisma.allocation.findUnique({ where: { userId_month: { userId, month: monthDate } } }),
    prisma.personalPlanning.findUnique({
      where: { userId_month: { userId, month: monthDate } },
      select: { confirmedAt: true },
    }),
  ]);
  const revenueCents = sumCents(incomeRows.map((row) => decimalToCents(row.amount)));
  const presentPercentage = allocation?.essentialPercentage ?? DEFAULT_ESSENTIAL_PERCENTAGE;
  const partPercentages = toPartPercentages(presentPercentage, allocation?.freePercentage ?? 0);
  return {
    month,
    hasPlanning: personalPlanning?.confirmedAt != null,
    revenueCents,
    presentPercentage,
    partPercentages,
    presentLimitCents: calculatePlannedCents(revenueCents, presentPercentage),
    partLimitCents: getPartCents(revenueCents, partPercentages),
  };
}

/** Meses com o planejamento individual confirmado, do mais recente ao mais antigo, e o primeiro. */
export type PlanningMonths = { months: string[]; firstPlannedMonth: string | null };

export async function getPlanningMonths(userId: string): Promise<PlanningMonths> {
  // O mês conta como planejado com o planejamento individual confirmado (feature 015, FR-004)
  const rows = await prisma.personalPlanning.findMany({
    where: { userId, confirmedAt: { not: null } },
    select: { month: true },
    orderBy: { month: "desc" },
  });
  const months = rows.map((row) => fromDbDate(row.month));
  return { months, firstPlannedMonth: months.at(-1) ?? null };
}

/** Categorias globais em ordem alfabética (pt-BR), para os seletores de categoria. */
export async function getCategoryOptions(): Promise<CategoryOption[]> {
  const rows = await prisma.category.findMany({ select: { id: true, name: true } });
  return rows.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
