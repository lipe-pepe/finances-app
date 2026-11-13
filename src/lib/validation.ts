import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { MAX_AMOUNT_CENTS, parseAmountToCents } from "@/lib/money";
import { PRESENT_PARTS } from "@/lib/present-parts";

// Schemas base compartilhados entre formulários (cliente) e Server Actions (servidor). As
// mensagens são chaves do dicionário (validation.*), traduzidas na tela (feature 008, R7).

export const NAME_MAX_LENGTH = 100;

/** Nome obrigatório, 1–100 caracteres após remover espaços nas pontas. */
export const nameSchema = z
  .string({ error: "validation.nameRequired" })
  .trim()
  .min(1, "validation.nameRequired")
  .max(NAME_MAX_LENGTH, "validation.nameMaxLength");

/**
 * Valor digitado pelo usuário (string) no formato do idioma, convertido para centavos.
 * Regras: maior que zero, no máximo 2 casas decimais e até 999.999.999,99.
 */
export function createAmountSchema(locale: Locale) {
  return z
    .string({ error: "validation.amountRequired" })
    .trim()
    .min(1, "validation.amountRequired")
    .transform((value, ctx) => {
      const cents = parseAmountToCents(value, locale);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: "validation.amountInvalid" });
        return z.NEVER;
      }
      if (cents <= 0) {
        ctx.addIssue({ code: "custom", message: "validation.amountPositive" });
        return z.NEVER;
      }
      if (cents > MAX_AMOUNT_CENTS) {
        ctx.addIssue({ code: "custom", message: "validation.amountMax" });
        return z.NEVER;
      }
      return cents;
    });
}

/** Valor no formato pt-BR (padrão das chamadas sem idioma). */
export const amountSchema = createAmountSchema("pt-BR");

/** Categoria obrigatória escolhida da lista (uuid). */
export const categoryIdSchema = z
  .string({ error: "validation.categoryRequired" })
  .min(1, "validation.categoryRequired")
  .pipe(z.uuid("validation.categoryRequired"));

/** Identificador (uuid) obrigatório. */
export const idSchema = z.uuid("validation.idInvalid");

/** Parte do Momento Presente do gasto: uma das três partes fixas (feature 006, FR-022). */
export const presentPartSchema = z.enum(PRESENT_PARTS, { error: "validation.partRequired" });
