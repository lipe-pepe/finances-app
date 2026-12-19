import "server-only";
import { getCoupleMonthControl, type CoupleMonthControl } from "@/features/couple-control/queries";
import { getCoupleHomeMonthData, type CoupleHomeMonthData } from "@/features/couple-home/queries";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { isMonthSettled } from "@/features/month-closing/queries";
import { getActualExpensesOfMonth, type ActualExpenseItem } from "@/features/control/queries";
import { getMonthLimits, type MonthLimits } from "@/features/planning/queries";
import { isClosedMonth, listMonthsSince, toPlanningMonth } from "@/lib/planning-month";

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
  /**
   * Fechamento do casal (feature 025): os gastos completos e os limites por parte, só num mês
   * fechado com o planejamento do casal confirmado; null nos outros casos.
   */
  coupleClosing: CoupleMonthControl | null;
  /** O acerto do casal no mês está marcado como acertado (feature 025) */
  settled: boolean;
};

/**
 * Meses do select (FR-001, feature 025), valendo para as duas abas: do mês do cadastro até o atual,
 * do mais recente ao mais antigo, mesmo os meses sem planejamento.
 */
export function getHomeMonths(today: string, signupMonth: string): string[] {
  return listMonthsSince(signupMonth, toPlanningMonth(today));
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

/**
 * As duas abas de um mês da Home. Em mês fechado com o planejamento do casal confirmado, traz também
 * o Fechamento do casal e o estado do acerto (feature 025). Usado pela troca de mês e pelo
 * Fechamento automático do começo do mês.
 */
export async function getHomeMonthBundle(
  userId: string,
  month: string,
  today: string,
): Promise<HomeMonthBundle> {
  const [individual, couple] = await Promise.all([
    getHomeMonthData(userId, month, today),
    getCoupleHomeMonthData(userId, month, today),
  ]);
  if (!couple || couple.status !== "closed") {
    return { individual, couple, coupleClosing: null, settled: false };
  }
  const [coupleClosing, context] = await Promise.all([
    getCoupleMonthControl(userId, month),
    getCoupleContext(userId),
  ]);
  const settled = coupleClosing && context ? await isMonthSettled(context.coupleId, month) : false;
  return { individual, couple, coupleClosing, settled };
}
