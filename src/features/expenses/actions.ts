"use server";

import { revalidatePath } from "next/cache";
import { CONTROL_ROUTE, PLANNING_ROUTE, HOME_ROUTE, WISHLIST_ROUTE } from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { currentPlanningMonthDate } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction, isValidId } from "@/lib/server-action";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import {
  createExpenseSchema,
  createExpenseUpdateSchema,
  type ExpenseInput,
  type ExpenseUpdateInput,
} from "@/features/expenses/schemas";

export async function createExpense(
  input: WithLocale<ExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = createExpenseSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    if (!(await categoryExists(parsed.data.categoryId))) {
      return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }

    const expense = await prisma.expense.create({
      data: {
        userId,
        // Só o mês atual é planejado (feature 010, FR-003)
        month: currentPlanningMonthDate(),
        name: parsed.data.name,
        amount: centsToDecimalString(parsed.data.amount),
        categoryId: parsed.data.categoryId,
        part: parsed.data.part,
      },
      select: { id: true },
    });
    // O planejado por categoria também aparece no Controle
    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id: expense.id });
  });
}

/** Edita nome, valor e categoria; a parte do gasto nunca muda (feature 007, FR-012). */
export async function updateExpense(
  id: string,
  input: WithLocale<ExpenseUpdateInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });
    const parsed = createExpenseUpdateSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    if (!(await categoryExists(parsed.data.categoryId))) {
      return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }

    // Filtro por userId e pelo mês atual: item de outro usuário ou de mês fechado (feature 010,
    // FR-009) resulta em 0 linhas alteradas (NOT_FOUND)
    const { count } = await prisma.expense.updateMany({
      where: { id, userId, month: currentPlanningMonthDate() },
      data: {
        name: parsed.data.name,
        amount: centsToDecimalString(parsed.data.amount),
        categoryId: parsed.data.categoryId,
      },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    // O planejado por categoria também aparece no Controle
    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    // O selo do desejo de origem na lista (feature 021); editar não muda a origem
    revalidatePath(WISHLIST_ROUTE, "page");
    return ok({ id });
  });
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });

    // Só apaga itens do mês atual; meses fechados não mudam (feature 010, FR-009)
    const { count } = await prisma.expense.deleteMany({
      where: { id, userId, month: currentPlanningMonthDate() },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    // O planejado por categoria também aparece no Controle
    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(CONTROL_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    // O selo do desejo de origem na lista (feature 021); editar não muda a origem
    revalidatePath(WISHLIST_ROUTE, "page");
    return ok();
  });
}
