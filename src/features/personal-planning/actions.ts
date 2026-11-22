"use server";

import { revalidatePath } from "next/cache";
import { HOME_ROUTE, PERSONAL_PLANNING_ROUTE, PLANNING_ROUTE } from "@/lib/app-routes";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { decimalToCents } from "@/lib/money";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import {
  confirmPersonalPlanningSchema,
  type ConfirmPersonalPlanningInput,
} from "@/features/personal-planning/schemas";

// Server Actions do planejamento individual (feature 015, contracts/server-actions.md). Todas
// partem do usuário autenticado: o cliente nunca envia `userId`.

type MonthResult = ActionResult<{ month: string }>;

/** O mês que a tela mostrou ainda é o mês atual? (virada de mês com a tela aberta) */
function isCurrentMonth(month: string): boolean {
  return month === getCurrentPlanningMonth(new Date());
}

/**
 * Confirma o planejamento individual do mês atual. Vale para o fluxo e para o botão da página
 * Planejamento (FR-004a), com ou sem casal. Exige renda maior que zero no banco. A confirmação é
 * gravada só na primeira vez (idempotente) e os carimbos de etapa nulos recebem a data de agora.
 */
export async function confirmPersonalPlanning(input: ConfirmPersonalPlanningInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = confirmPersonalPlanningSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    const monthDate = toDbDate(month);
    const incomes = await prisma.income.findMany({
      where: { userId, month: monthDate },
      select: { amount: true },
    });
    const revenueCents = incomes.reduce((total, row) => total + decimalToCents(row.amount), 0);
    if (revenueCents <= 0) return fail({ code: "INCOME_REQUIRED" });

    await prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.personalPlanning.upsert({
        where: { userId_month: { userId, month: monthDate } },
        create: { userId, month: monthDate, incomeSavedAt: now, expensesSavedAt: now, confirmedAt: now },
        update: {},
      });
      // Só preenche o que está nulo: nem a confirmação nem os carimbos antigos mudam
      await tx.personalPlanning.updateMany({
        where: { userId, month: monthDate, incomeSavedAt: null },
        data: { incomeSavedAt: now },
      });
      await tx.personalPlanning.updateMany({
        where: { userId, month: monthDate, expensesSavedAt: null },
        data: { expensesSavedAt: now },
      });
      await tx.personalPlanning.updateMany({
        where: { userId, month: monthDate, confirmedAt: null },
        data: { confirmedAt: now },
      });
    });

    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(PERSONAL_PLANNING_ROUTE, "layout");
    return ok({ month });
  });
}
