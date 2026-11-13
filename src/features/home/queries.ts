import "server-only";
import { getActualExpensesOfMonth, type ActualExpenseItem } from "@/features/control/queries";
import { getMonthLimits, getPlanningMonths, type MonthLimits } from "@/features/planning/queries";
import { isClosedMonth, listMonthsDescending, toPlanningMonth } from "@/lib/planning-month";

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

/** Meses do select (FR-007): do primeiro mês planejado até o atual; sem planejamento, só o atual. */
export async function getHomeMonths(userId: string, today: string): Promise<string[]> {
  const currentMonth = toPlanningMonth(today);
  const { firstPlannedMonth } = await getPlanningMonths(userId);
  if (!firstPlannedMonth || firstPlannedMonth > currentMonth) {
    return [currentMonth];
  }
  return listMonthsDescending(firstPlannedMonth, currentMonth);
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
