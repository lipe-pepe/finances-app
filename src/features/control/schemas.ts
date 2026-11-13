import { z } from "zod";
import { isInMonth, isValidCalendarDate } from "@/lib/calendar";
import type { Locale } from "@/i18n/locales";
import {
  categoryIdSchema,
  createAmountSchema,
  nameSchema,
  presentPartSchema,
} from "@/lib/validation";

/**
 * Gasto realizado (Controle): nome, valor, categoria, data e parte (feature 006), todos obrigatórios.
 * A data precisa estar no mês de `today` (FR-009); por isso o schema é criado com o "hoje"
 * calculado no momento da validação, no cliente e no servidor. O valor segue o formato do idioma.
 */
export function createActualExpenseSchema(today: string, locale: Locale = "pt-BR") {
  return z.object({
    name: nameSchema,
    amount: createAmountSchema(locale),
    categoryId: categoryIdSchema,
    part: presentPartSchema,
    spentOn: z.string({ error: "validation.dateRequired" }).superRefine((value, ctx) => {
      // Uma mensagem por vez: vazio → formato/dia inexistente → fora do mês
      if (value.trim() === "") {
        ctx.addIssue({ code: "custom", message: "validation.dateRequired" });
      } else if (!isValidCalendarDate(value)) {
        ctx.addIssue({ code: "custom", message: "validation.dateInvalid" });
      } else if (!isInMonth(value, today)) {
        ctx.addIssue({ code: "custom", message: "validation.dateOutOfMonth" });
      }
    }),
  });
}

export type ActualExpenseInput = z.input<ReturnType<typeof createActualExpenseSchema>>;
