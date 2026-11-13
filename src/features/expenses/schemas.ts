import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import {
  categoryIdSchema,
  createAmountSchema,
  nameSchema,
  presentPartSchema,
} from "@/lib/validation";

// Gasto do Momento Presente: nome, valor, categoria e parte (feature 006) obrigatórios
export function createExpenseSchema(locale: Locale) {
  return z.object({
    name: nameSchema,
    amount: createAmountSchema(locale),
    categoryId: categoryIdSchema,
    part: presentPartSchema,
  });
}

/**
 * Edição de gasto do Momento Presente (feature 007, FR-012): a parte é fixa desde a criação, então
 * não faz parte da edição; um `part` enviado é descartado pelo Zod.
 */
export function createExpenseUpdateSchema(locale: Locale) {
  return createExpenseSchema(locale).omit({ part: true });
}

/** Schemas em pt-BR (padrão das chamadas sem idioma). */
export const expenseSchema = createExpenseSchema("pt-BR");
export const expenseUpdateSchema = createExpenseUpdateSchema("pt-BR");

export type ExpenseInput = z.input<typeof expenseSchema>;
export type ExpenseUpdateInput = z.input<typeof expenseUpdateSchema>;
