import "server-only";
import { createActualExpenseSchema, type ActualExpenseInput } from "@/features/control/schemas";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import { fieldError, validationError, type ActionError } from "@/lib/action-result";
import { getToday, toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import type { PresentPart } from "@/lib/present-parts";

// Validação compartilhada dos gastos realizados: Controle individual e Controle do casal
// (feature 016, research R4). Só valida e converte; quem grava decide o dono do gasto.

export type ActualExpenseData = {
  name: string;
  amount: string;
  categoryId: string;
  spentOn: Date;
  /** Parte do Momento Presente (feature 006) */
  part: PresentPart;
};

export type ParsedActualExpense =
  | { valid: true; data: ActualExpenseData }
  | { valid: false; failure: { ok: false; error: ActionError } };

/**
 * Valida a entrada com o "hoje" do momento da chamada (cobre a virada do mês) e o valor no formato
 * do idioma de quem digitou (feature 008).
 */
export async function parseActualExpenseInput(
  input: WithLocale<ActualExpenseInput>,
): Promise<ParsedActualExpense> {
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
