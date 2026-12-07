"use server";

import { revalidatePath } from "next/cache";
import { PLANNING_ROUTE, HOME_ROUTE, LISTS_ROUTE } from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { currentPlanningMonthDate } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { authenticatedAction, isValidId } from "@/lib/server-action";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import { createGoalSchema, type GoalInput } from "@/features/goals/schemas";

export async function createGoal(
  input: WithLocale<GoalInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = createGoalSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { categoryId, listItemId } = parsed.data;
    // A categoria é opcional; só é verificada quando informada
    if (categoryId && !(await categoryExists(categoryId))) {
      return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }

    // Meta vinda da lista (feature 023): o item precisa ser do usuário e do tipo meta; o "Total" é a
    // fotografia do valor dele agora. O valor digitado é o da parcela.
    const source = listItemId
      ? await prisma.listItem.findFirst({
          where: { id: listItemId, userId, kind: "goal" },
          select: { amount: true },
        })
      : null;
    if (listItemId && !source) return fail({ code: "LIST_ITEM_NOT_FOUND" });

    let goal: { id: string };
    try {
      goal = await prisma.goal.create({
        data: {
          userId,
          // Só o mês atual é planejado (feature 010, FR-003)
          month: currentPlanningMonthDate(),
          name: parsed.data.name,
          amount: centsToDecimalString(parsed.data.amount),
          categoryId,
          ...(source ? { listItemId, listItemTotal: source.amount } : {}),
        },
        select: { id: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) return fail({ code: "LIST_ITEM_ALREADY_PLANNED" });
      throw error;
    }
    // O selo "No planejamento deste mês" da lista
    revalidatePath(LISTS_ROUTE, "page");
    revalidatePath(PLANNING_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id: goal.id });
  });
}

export async function updateGoal(
  id: string,
  input: WithLocale<GoalInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });
    const parsed = createGoalSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { categoryId } = parsed.data;
    if (categoryId && !(await categoryExists(categoryId))) {
      return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }

    // Filtro por userId e pelo mês atual: item de outro usuário ou de mês fechado (feature 010,
    // FR-009) resulta em 0 linhas alteradas (NOT_FOUND)
    const { count } = await prisma.goal.updateMany({
      where: { id, userId, month: currentPlanningMonthDate() },
      data: {
        name: parsed.data.name,
        amount: centsToDecimalString(parsed.data.amount),
        categoryId,
      },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(PLANNING_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id });
  });
}

export async function deleteGoal(id: string): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });

    // Só apaga itens do mês atual; meses fechados não mudam (feature 010, FR-009)
    const { count } = await prisma.goal.deleteMany({
      where: { id, userId, month: currentPlanningMonthDate() },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(LISTS_ROUTE, "page");
    revalidatePath(PLANNING_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}
