"use server";

import { revalidatePath } from "next/cache";
import { COUPLE_PLAN_PAGE_ROUTE, PLANNING_ROUTE, HOME_ROUTE } from "@/lib/app-routes";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { centsToDecimalString } from "@/lib/money";
import { currentPlanningMonthDate } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction, isValidId } from "@/lib/server-action";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import { createIncomeSchema, type IncomeInput } from "@/features/incomes/schemas";

export async function createIncome(
  input: WithLocale<IncomeInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = createIncomeSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    const income = await prisma.income.create({
      data: {
        userId,
        // Só o mês atual é planejado (feature 010, FR-003)
        month: currentPlanningMonthDate(),
        name: parsed.data.name,
        amount: centsToDecimalString(parsed.data.amount),
      },
      select: { id: true },
    });
    revalidatePath(PLANNING_ROUTE, "page");
    // A renda muda a proporção do casal na página livre do casal (feature 015)
    revalidatePath(COUPLE_PLAN_PAGE_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id: income.id });
  });
}

export async function updateIncome(
  id: string,
  input: WithLocale<IncomeInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });
    const parsed = createIncomeSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    // Filtro por userId e pelo mês atual: item de outro usuário ou de mês fechado (feature 010,
    // FR-009) resulta em 0 linhas alteradas (NOT_FOUND)
    const { count } = await prisma.income.updateMany({
      where: { id, userId, month: currentPlanningMonthDate() },
      data: { name: parsed.data.name, amount: centsToDecimalString(parsed.data.amount) },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(PLANNING_ROUTE, "page");
    // A renda muda a proporção do casal na página livre do casal (feature 015)
    revalidatePath(COUPLE_PLAN_PAGE_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id });
  });
}

export async function deleteIncome(id: string): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });

    // Só apaga itens do mês atual; meses fechados não mudam (feature 010, FR-009)
    const { count } = await prisma.income.deleteMany({
      where: { id, userId, month: currentPlanningMonthDate() },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidatePath(PLANNING_ROUTE, "page");
    // A renda muda a proporção do casal na página livre do casal (feature 015)
    revalidatePath(COUPLE_PLAN_PAGE_ROUTE, "page");
    // A Home mostra os mesmos dados do mês (feature 009, FR-017)
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}
