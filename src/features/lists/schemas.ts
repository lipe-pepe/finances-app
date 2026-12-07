import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { monthSchema } from "@/features/couple-planning/schemas";
import { NO_CATEGORY } from "@/features/goals/schemas";
import { categoryIdSchema, createAmountSchema, idSchema, nameSchema } from "@/lib/validation";

// Schemas das listas (features 021 e 023), usados no formulário (cliente) e repetidos nas
// Server Actions (servidor). As mensagens são chaves do dicionário.

/** Tipo da lista, na ordem em que a página as mostra (feature 023, FR-003). */
export const LIST_KINDS = ["pending", "wish", "goal"] as const;
export const listKindSchema = z.enum(LIST_KINDS, { error: "validation.idInvalid" });
export type ListKind = z.infer<typeof listKindSchema>;

/** Dono do item: a própria pessoa ou o casal. */
export const LIST_SCOPES = ["individual", "couple"] as const;
export const listScopeSchema = z.enum(LIST_SCOPES, { error: "validation.idInvalid" });
export type ListScope = z.infer<typeof listScopeSchema>;

/** Tamanho máximo do link (igual à coluna `url`). */
export const LIST_ITEM_URL_MAX_LENGTH = 2048;

const HTTP_PROTOCOL = /^https?:\/\//i;
// Esquema explícito (ex.: "javascript:", "mailto:"): depois dos ":" não vem dígito, que seria porta
const OTHER_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i;

/**
 * Link opcional do item (research R5). Vazio vira `null`; sem protocolo ganha `https://`; só
 * aceita http(s) e um host com ponto (ou `localhost`). Roda também no servidor, então um
 * `javascript:` nunca chega ao banco.
 */
export const listItemUrlSchema = z.string().transform((raw, ctx): string | null => {
  const value = raw.trim();
  if (value === "") return null;

  let candidate = value;
  if (!HTTP_PROTOCOL.test(value)) {
    if (OTHER_SCHEME.test(value)) {
      ctx.addIssue({ code: "custom", message: "lists.errors.urlInvalid" });
      return z.NEVER;
    }
    candidate = `https://${value}`;
  }

  if (candidate.length > LIST_ITEM_URL_MAX_LENGTH) {
    ctx.addIssue({ code: "custom", message: "lists.errors.urlTooLong" });
    return z.NEVER;
  }

  let hostname: string;
  try {
    hostname = new URL(candidate).hostname;
  } catch {
    ctx.addIssue({ code: "custom", message: "lists.errors.urlInvalid" });
    return z.NEVER;
  }
  if (hostname !== "localhost" && !hostname.includes(".")) {
    ctx.addIssue({ code: "custom", message: "lists.errors.urlInvalid" });
    return z.NEVER;
  }
  return candidate;
});

/** Meta: categoria opcional ("", "Sem categoria" ou nulo viram `null`), como nas metas planejadas. */
const goalCategorySchema = z
  .union([z.literal(""), z.literal(NO_CATEGORY), z.uuid(), z.null()], {
    error: "validation.categoryInvalid",
  })
  .optional()
  .transform((value) => (value && value !== NO_CATEGORY ? value : null));

/** Em metas não há link (FR-007): o que vier é descartado. */
const noUrlSchema = z
  .unknown()
  .optional()
  .transform((): null => null);

/**
 * Novo item de lista: tipo, nome, valor no formato do idioma (vira centavos), categoria e link.
 * O tipo decide as regras: meta tem categoria opcional e não tem link (FR-007, FR-008a); pendência e
 * desejo têm categoria obrigatória e link opcional.
 */
export function createListItemSchema(locale: Locale, kind: ListKind) {
  const isGoal = kind === "goal";
  return z.object({
    kind: listKindSchema,
    scope: listScopeSchema,
    name: nameSchema,
    amount: createAmountSchema(locale),
    categoryId: isGoal ? goalCategorySchema : categoryIdSchema,
    url: isGoal ? noUrlSchema : listItemUrlSchema.optional(),
  });
}

/** Edição de um item: os mesmos campos e o id. */
export function createListItemUpdateSchema(locale: Locale, kind: ListKind) {
  return createListItemSchema(locale, kind).extend({ id: idSchema });
}

/** Exclusão de um item. */
export const listItemDeleteSchema = z.object({ scope: listScopeSchema, id: idSchema });

/** Adicionar uma pendência ou um desejo ao planejamento do mês atual (telas do mês). */
export const addListItemToPlanningSchema = z.object({
  scope: listScopeSchema,
  listItemId: idSchema,
  month: monthSchema,
});

export type ListItemInput = {
  kind: ListKind;
  scope: ListScope;
  name: string;
  amount: string;
  categoryId?: string | null;
  url?: string;
};
export type ListItemUpdateInput = ListItemInput & { id: string };
export type ListItemDeleteInput = z.input<typeof listItemDeleteSchema>;
export type AddListItemToPlanningInput = z.input<typeof addListItemToPlanningSchema>;
