"use server";

import { revalidatePath } from "next/cache";
import { parseActualExpenseInput } from "@/features/control/parse-actual-expense";
import type { ActualExpenseInput } from "@/features/control/schemas";
import type { WithLocale } from "@/i18n/locales";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { CONTROL_ROUTE, HOME_ROUTE } from "@/lib/app-routes";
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

    // Filtro por userId: gasto de outro usuário resulta em NOT_FOUND
    const { count } = await prisma.actualExpense.updateMany({
      where: { id, userId },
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

    const { count } = await prisma.actualExpense.deleteMany({ where: { id, userId } });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}
