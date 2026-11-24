import "server-only";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { getActualExpensesOfMonth, type ActualExpenseItem } from "@/features/control/queries";
import { getMonthLimits, getPlanningMonths, type MonthLimits } from "@/features/planning/queries";
import { fromDbDate } from "@/lib/calendar";
import { isClosedMonth, listMonthsDescending, toPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";

// Dados da Home (feature 009), por mês. O planejamento de cada mês vem da feature 010.

/**
 * Estado do mês na Home (data-model.md):
 * - open: mês atual com planejamento (painel + formulário)
 * - unplanned: mês atual sem planejamento ("Faça o planejamento de <mês>")
 * - closed: mês anterior com planejamento (painel + aviso de mês fechado)
 * - closedUnplanned: mês anterior sem planejamento ("Este mês não foi planejado.")
 */
export type HomeMonthStatus = "open" | "unplanned" | "closed" | "closedUnplanned";

export type HomeMonthData = {
  /** "YYYY-MM-01" */
  month: string;
  status: HomeMonthStatus;
  actualExpenses: ActualExpenseItem[];
  limits: MonthLimits;
};

/** Os dois lados de um mês da Home: a aba Individual e a aba Casal (null sem casal, feature 014). */
export type HomeMonthBundle = {
  individual: HomeMonthData;
  couple: CoupleHomeMonthData | null;
};

/** Primeiro mês com planejamento confirmado do casal do usuário, ou null sem casal ou sem planejamento. */
async function getFirstCouplePlannedMonth(userId: string): Promise<string | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;
  const first = await prisma.couplePlanning.findFirst({
    where: { coupleId: context.coupleId, confirmedAt: { not: null } },
    orderBy: { month: "asc" },
    select: { month: true },
  });
  return first ? fromDbDate(first.month) : null;
}

/**
 * Meses do select (FR-007), valendo para as duas abas: do primeiro mês planejado, individual ou do
 * casal, até o atual; sem nenhum planejamento, só o atual.
 */
export async function getHomeMonths(userId: string, today: string): Promise<string[]> {
  const currentMonth = toPlanningMonth(today);
  const [{ firstPlannedMonth }, firstCoupleMonth] = await Promise.all([
    getPlanningMonths(userId),
    getFirstCouplePlannedMonth(userId),
  ]);
  const candidates = [firstPlannedMonth, firstCoupleMonth].filter(
    (month): month is string => month !== null && month <= currentMonth,
  );
  if (candidates.length === 0) return [currentMonth];
  return listMonthsDescending(candidates.sort()[0], currentMonth);
}

/** Gastos, limites e estado de um mês para a Home. Toda consulta filtra pelo usuário. */
export async function getHomeMonthData(
  userId: string,
  month: string,
  today: string,
): Promise<HomeMonthData> {
  const [actualExpenses, limits] = await Promise.all([
    getActualExpensesOfMonth(userId, month),
    getMonthLimits(userId, month),
  ]);
  const closed = isClosedMonth(month, toPlanningMonth(today));
  const status: HomeMonthStatus = closed
    ? limits.hasPlanning
      ? "closed"
      : "closedUnplanned"
    : limits.hasPlanning
      ? "open"
      : "unplanned";
  return { month, status, actualExpenses, limits };
}
