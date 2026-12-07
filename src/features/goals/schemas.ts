import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { createAmountSchema, nameSchema } from "@/lib/validation";

/** Valor da opção "Sem categoria" no seletor (o Radix Select não aceita valor vazio). */
export const NO_CATEGORY = "none";

// Meta futura: nome, valor e categoria opcional (vazia/"sem categoria" vira null)
export function createGoalSchema(locale: Locale) {
  return z.object({
    name: nameSchema,
    amount: createAmountSchema(locale),
    categoryId: z
      .union([z.literal(""), z.literal(NO_CATEGORY), z.uuid(), z.null()], {
        error: "validation.categoryInvalid",
      })
      .optional()
      .transform((value) => (value && value !== NO_CATEGORY ? value : null)),
    // Item da Lista de Metas de origem (feature 023); só vale ao criar
    listItemId: z.uuid("validation.idInvalid").nullable().optional(),
  });
}

/** Schema em pt-BR (padrão das chamadas sem idioma). */
export const goalSchema = createGoalSchema("pt-BR");

export type GoalInput = z.input<typeof goalSchema>;
