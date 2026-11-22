"use server";

import { revalidatePath } from "next/cache";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { parseActualExpenseInput } from "@/features/control/parse-actual-expense";
import type { ActualExpenseInput } from "@/features/control/schemas";
import type { WithLocale } from "@/i18n/locales";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { CONTROL_ROUTE, COUPLE_CONTROL_ROUTE, HOME_ROUTE } from "@/lib/app-routes";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";

// Gastos realizados do casal (feature 014). Nenhuma action altera os gastos individuais (FR-022);
// editar e apagar gastos do casal ficam fora do escopo (FR-021).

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
    revalidatePath(HOME_ROUTE, "page");
    // O gasto também aparece no Controle individual de quem registrou (feature 015, FR-023)
    revalidatePath(CONTROL_ROUTE, "page");
    revalidatePath(COUPLE_CONTROL_ROUTE, "page");
    return ok({ id: expense.id });
  });
}
