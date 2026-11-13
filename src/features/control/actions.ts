"use server";

import { revalidatePath } from "next/cache";
import { createActualExpenseSchema, type ActualExpenseInput } from "@/features/control/schemas";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import {
  fail,
  fieldError,
  ok,
  validationError,
  type ActionError,
  type ActionResult,
} from "@/lib/action-result";
import { CONTROL_ROUTE, HOME_ROUTE } from "@/lib/app-routes";
import { getToday, toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import type { PresentPart } from "@/lib/present-parts";
import { authenticatedAction, isValidId } from "@/lib/server-action";

// Gastos realizados (Controle). Nenhuma destas actions lê ou altera os gastos planejados (FR-010).

type ActualExpenseData = {
  name: string;
  amount: string;
  categoryId: string;
  spentOn: Date;
  /** Parte do Momento Presente (feature 006) */
  part: PresentPart;
};

type ParsedInput =
  | { valid: true; data: ActualExpenseData }
  | { valid: false; failure: { ok: false; error: ActionError } };

/**
 * Valida a entrada com o "hoje" do momento da chamada (cobre a virada do mês) e o valor no formato
 * do idioma de quem digitou (feature 008).
 */
async function parseInput(input: WithLocale<ActualExpenseInput>): Promise<ParsedInput> {
  const schema = createActualExpenseSchema(getToday(new Date()), inputLocale(input));
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { valid: false, failure: validationError(parsed.error) };
  if (!(await categoryExists(parsed.data.categoryId))) {
    return { valid: false, failure: fieldError("categoryId", MISSING_CATEGORY_MESSAGE) };
  }
  return {
    valid: true,
    data: {
      name: parsed.data.name,
      amount: centsToDecimalString(parsed.data.amount),
      categoryId: parsed.data.categoryId,
      spentOn: toDbDate(parsed.data.spentOn),
      part: parsed.data.part,
    },
  };
}

export async function createActualExpense(
  input: WithLocale<ActualExpenseInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = await parseInput(input);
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
    const parsed = await parseInput(input);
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
