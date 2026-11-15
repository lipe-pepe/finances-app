"use server";

import { revalidatePath } from "next/cache";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { createActualExpenseSchema, type ActualExpenseInput } from "@/features/control/schemas";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { HOME_ROUTE } from "@/lib/app-routes";
import { getToday, toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";

// Gastos realizados do casal (feature 014). Nenhuma action lê ou altera os gastos individuais
// (FR-022); editar e apagar gastos do casal ficam fora do escopo (FR-021).

/**
 * Registra um gasto do casal para quem o registrou. O casal e o autor vêm da sessão: o corpo da
 * chamada nunca decide `coupleId` nem `userId`. Só a Home é revalidada; o Controle individual não
 * mostra gastos do casal.
 */
export async function createCoupleActualExpense(
  input: WithLocale<ActualExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const context = await getCoupleContext(userId);
    if (!context) return fail({ code: "NOT_FOUND" });

    // "Hoje" do momento da chamada (cobre a virada do mês) e o valor no formato do idioma
    const schema = createActualExpenseSchema(getToday(new Date()), inputLocale(input));
    const parsed = schema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    if (!(await categoryExists(parsed.data.categoryId))) {
      return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }

    const expense = await prisma.coupleActualExpense.create({
      data: {
        coupleId: context.coupleId,
        userId,
        name: parsed.data.name,
        amount: centsToDecimalString(parsed.data.amount),
        categoryId: parsed.data.categoryId,
        spentOn: toDbDate(parsed.data.spentOn),
        part: parsed.data.part,
      },
      select: { id: true },
    });
    revalidatePath(HOME_ROUTE, "page");
    return ok({ id: expense.id });
  });
}
