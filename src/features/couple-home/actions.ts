"use server";

import { revalidatePath } from "next/cache";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { parseActualExpenseInput } from "@/features/control/parse-actual-expense";
import type { ActualExpenseInput } from "@/features/control/schemas";
import type { WithLocale } from "@/i18n/locales";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import {
  CONTROL_ROUTE,
  HOME_ROUTE,
} from "@/lib/app-routes";
import { fromDbDate, getToday } from "@/lib/calendar";
import { currentPlanningMonthDate, isClosedMonth, toPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction, isValidId } from "@/lib/server-action";

// Gastos realizados do casal (feature 014). Nenhuma action altera os gastos individuais (FR-022).
// Desde a feature 016, qualquer membro do casal edita e apaga qualquer gasto do casal (FR-012,
// que substitui o FR-021 da 014); quem pagou (`userId`) e o casal nunca mudam na edição (FR-013).

/**
 * Registra um gasto do casal para quem o registrou. O casal e o autor vêm da sessão: o corpo da
 * chamada nunca decide `coupleId` nem `userId`. Revalida a Home e o Controle: o gasto aparece no
 * Controle individual de quem registrou, com o coração e sem edição (feature 015).
 */
export async function createCoupleActualExpense(
  input: WithLocale<ActualExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const context = await getCoupleContext(userId);
    if (!context) return fail({ code: "NOT_FOUND" });

    const parsed = await parseActualExpenseInput(input);
    if (!parsed.valid) return parsed.failure;

    const expense = await prisma.coupleActualExpense.create({
      data: {
        coupleId: context.coupleId,
        userId,
        ...parsed.data,
      },
      select: { id: true },
    });
    // Também no Controle individual de quem registrou (feature 015) e no do casal (feature 016)
    revalidateCoupleExpensePages();
    return ok({ id: expense.id });
  });
}

/** Telas que mostram os gastos do casal: Home, Controle individual (do autor) e Controle do casal. */
function revalidateCoupleExpensePages(): void {
  revalidatePath(HOME_ROUTE, "page");
  revalidatePath(CONTROL_ROUTE, "page");
}

/**
 * Edita um gasto do casal. O casal vem da sessão e o filtro `{ id, coupleId }` faz um não membro (ou
 * um gasto de outro casal) cair em NOT_FOUND sem revelar que o gasto existe. O `data` tem só os
 * campos editáveis: `userId` (quem pagou) e `coupleId` nunca entram.
 */
export async function updateCoupleActualExpense(
  id: string,
  input: WithLocale<ActualExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });
    const context = await getCoupleContext(userId);
    if (!context) return fail({ code: "NOT_FOUND" });

    const parsed = await parseActualExpenseInput(input);
    if (!parsed.valid) return parsed.failure;

    // Mês fechado é somente leitura (feature 025, FR-004)
    const closed = await rejectClosedCoupleMonth(id, context.coupleId);
    if (closed) return closed;

    const { name, amount, categoryId, spentOn, part } = parsed.data;
    const { count } = await prisma.coupleActualExpense.updateMany({
      // O filtro de data protege contra corrida com a virada do mês
      where: { id, coupleId: context.coupleId, spentOn: { gte: currentPlanningMonthDate() } },
      data: { name, amount, categoryId, spentOn, part },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateCoupleExpensePages();
    return ok({ id });
  });
}

/** Apaga um gasto do casal, de qualquer membro. Mesmo filtro `{ id, coupleId }` da edição. */
export async function deleteCoupleActualExpense(id: string): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    if (!isValidId(id)) return fail({ code: "NOT_FOUND" });
    const context = await getCoupleContext(userId);
    if (!context) return fail({ code: "NOT_FOUND" });

    const closed = await rejectClosedCoupleMonth(id, context.coupleId);
    if (closed) return closed;

    const { count } = await prisma.coupleActualExpense.deleteMany({
      where: { id, coupleId: context.coupleId, spentOn: { gte: currentPlanningMonthDate() } },
    });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateCoupleExpensePages();
    return ok();
  });
}

/**
 * Mês fechado é somente leitura (feature 025, FR-004): se o gasto do casal for de um mês anterior ao
 * atual, devolve CLOSED_MONTH. Gasto inexistente (ou de outro casal) passa direto e cai em NOT_FOUND.
 */
async function rejectClosedCoupleMonth(id: string, coupleId: string) {
  const expense = await prisma.coupleActualExpense.findFirst({
    where: { id, coupleId },
    select: { spentOn: true },
  });
  if (!expense) return null;
  const currentMonth = toPlanningMonth(getToday(new Date()));
  return isClosedMonth(toPlanningMonth(fromDbDate(expense.spentOn)), currentMonth)
    ? fail({ code: "CLOSED_MONTH" })
    : null;
}
