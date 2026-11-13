import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { createAmountSchema, nameSchema } from "@/lib/validation";

// Ganho: nome e valor (texto digitado no formato do idioma, convertido para centavos)
export function createIncomeSchema(locale: Locale) {
  return z.object({
    name: nameSchema,
    amount: createAmountSchema(locale),
  });
}

/** Schema em pt-BR (padrão das chamadas sem idioma). */
export const incomeSchema = createIncomeSchema("pt-BR");

export type IncomeInput = z.input<typeof incomeSchema>;
