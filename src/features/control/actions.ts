"use server";

import { revalidatePath } from "next/cache";
import { parseActualExpenseInput } from "@/features/control/parse-actual-expense";
import type { ActualExpenseInput } from "@/features/control/schemas";
import type { WithLocale } from "@/i18n/locales";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { CONTROL_ROUTE, HOME_ROUTE } from "@/lib/app-routes";
import { currentPlanningMonthDate, isClosedMonth, toPlanningMonth } from "@/lib/planning-month";
import { fromDbDate, getToday } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";
import { authenticatedAction, isValidId } from "@/lib/server-action";

// Gastos realizados (Controle). Nenhuma destas actions lê ou altera os gastos planejados (FR-010).

export async function createActualExpense(
  input: WithLocale<ActualExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = await parseActualExpenseInput(input);
    if (!parsed.valid) return parsed.failure;

    const actualExpense = await prisma.actualExpense.create({
      data: { userId, ...parsed.data },
      select: { id: true },
    });
    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id: actualExpense.id });
  });
}

export async function updateActualExpense(
  id: string,
  input: WithLocale<ActualExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });
    const parsed = await parseActualExpenseInput(input);
    if (!parsed.valid) return parsed.failure;

    // Mês fechado é somente leitura (feature 025, FR-004)
    const closed = await rejectClosedMonth(id, userId);
    if (closed) return closed;

    // Filtro por userId: gasto de outro usuário resulta em NOT_FOUND. O filtro de data protege
    // contra corrida com a virada do mês.
    const { count } = await prisma.actualExpense.updateMany({
      where: { id, userId, spentOn: { gte: currentPlanningMonthDate() } },
      data: parsed.data,
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id });
  });
}

export async function deleteActualExpense(id: string): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });

    const closed = await rejectClosedMonth(id, userId);
    if (closed) return closed;

    const { count } = await prisma.actualExpense.deleteMany({
      where: { id, userId, spentOn: { gte: currentPlanningMonthDate() } },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}

/**
 * Mês fechado é somente leitura (feature 025, FR-004): lê o gasto do usuário e, se ele for de um mês
 * anterior ao atual, devolve CLOSED_MONTH. Gasto inexistente (ou de outro usuário) passa direto: o
 * `where` da escrita responde NOT_FOUND como antes.
 */
async function rejectClosedMonth(id: string, userId: string) {
  const expense = await prisma.actualExpense.findFirst({ where: { id, userId }, select: { spentOn: true } });
  if (!expense) return null;
  const currentMonth = toPlanningMonth(getToday(new Date()));
  return isClosedMonth(toPlanningMonth(fromDbDate(expense.spentOn)), currentMonth)
    ? fail({ code: "CLOSED_MONTH" })
    : null;
}
