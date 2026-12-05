import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { monthSchema } from "@/features/couple-planning/schemas";
import { categoryIdSchema, createAmountSchema, idSchema, nameSchema } from "@/lib/validation";

// Schemas da lista de desejos (feature 021), usados no formulário (cliente) e repetidos nas
// Server Actions (servidor). As mensagens são chaves do dicionário.

/** Dono do desejo: a própria pessoa ou o casal. */
export const WISH_SCOPES = ["individual", "couple"] as const;
export const wishScopeSchema = z.enum(WISH_SCOPES, { error: "validation.idInvalid" });
export type WishScope = z.infer<typeof wishScopeSchema>;

/** Tamanho máximo do link (igual à coluna `url`). */
export const WISH_URL_MAX_LENGTH = 2048;

const HTTP_PROTOCOL = /^https?:\/\//i;
// Esquema explícito (ex.: "javascript:", "mailto:"): depois dos ":" não vem dígito, que seria porta
const OTHER_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i;

/**
 * Link opcional do desejo (research R5). Vazio vira `null`; sem protocolo ganha `https://`; só
 * aceita http(s) e um host com ponto (ou `localhost`). Roda também no servidor, então um
 * `javascript:` nunca chega ao banco.
 */
export const wishUrlSchema = z.string().transform((raw, ctx): string | null => {
  const value = raw.trim();
  if (value === "") return null;

  let candidate = value;
  if (!HTTP_PROTOCOL.test(value)) {
    if (OTHER_SCHEME.test(value)) {
      ctx.addIssue({ code: "custom", message: "wishlist.errors.urlInvalid" });
      return z.NEVER;
    }
    candidate = `https://${value}`;
  }

  if (candidate.length > WISH_URL_MAX_LENGTH) {
    ctx.addIssue({ code: "custom", message: "wishlist.errors.urlTooLong" });
    return z.NEVER;
  }

  let hostname: string;
  try {
    hostname = new URL(candidate).hostname;
  } catch {
    ctx.addIssue({ code: "custom", message: "wishlist.errors.urlInvalid" });
    return z.NEVER;
  }
  if (hostname !== "localhost" && !hostname.includes(".")) {
    ctx.addIssue({ code: "custom", message: "wishlist.errors.urlInvalid" });
    return z.NEVER;
  }
  return candidate;
});

/**
 * Novo desejo: nome, valor no formato do idioma (vira centavos), categoria obrigatória (feature 022,
 * FR-022) e link opcional.
 */
export function createWishSchema(locale: Locale) {
  return z.object({
    scope: wishScopeSchema,
    name: nameSchema,
    amount: createAmountSchema(locale),
    categoryId: categoryIdSchema,
    url: wishUrlSchema.optional(),
  });
}

/** Edição de um desejo: os mesmos campos e o id. */
export function createWishUpdateSchema(locale: Locale) {
  return createWishSchema(locale).extend({ id: idSchema });
}

/** Exclusão de um desejo. */
export const wishDeleteSchema = z.object({ scope: wishScopeSchema, id: idSchema });

/** Adicionar um desejo ao planejamento do mês atual (telas do mês). */
export const addWishToPlanningSchema = z.object({
  scope: wishScopeSchema,
  wishId: idSchema,
  month: monthSchema,
});

export type WishInput = z.input<ReturnType<typeof createWishSchema>>;
export type WishUpdateInput = z.input<ReturnType<typeof createWishUpdateSchema>>;
export type WishDeleteInput = z.input<typeof wishDeleteSchema>;
export type AddWishToPlanningInput = z.input<typeof addWishToPlanningSchema>;
