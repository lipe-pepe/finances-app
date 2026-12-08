import { z } from "zod";
import type { Locale } from "@/i18n/locales";
import { MAX_AMOUNT_CENTS } from "@/lib/money";
import { categoryIdSchema, createAmountSchema, nameSchema } from "@/lib/validation";

// Schemas das etapas do planejamento do casal (feature 012), usados no cliente (formulários) e
// repetidos no servidor (Server Actions). As mensagens são chaves do dicionário.

/** Máximo de itens por lista (por pessoa na Receita, por grupo nos Gastos). */
export const MAX_ITEMS_PER_LIST = 100;

const amountCentsSchema = z
  .number({ error: "validation.amountRequired" })
  .int("validation.amountInvalid")
  .min(1, "validation.amountPositive")
  .max(MAX_AMOUNT_CENTS, "validation.amountMax");

/** Item com nome e valor em centavos (ganho). */
export const plannedItemSchema = z.object({
  name: nameSchema,
  amountCents: amountCentsSchema,
});

const listItemIdSchema = z.uuid("validation.idInvalid").nullable().optional();

/**
 * Gasto planejado: categoria obrigatória. `listItemId` é o item de origem das listas (features 021 e
 * 023): pendência nos essenciais e desejo nos livres, conferido na action.
 */
export const coupleExpenseItemSchema = plannedItemSchema.extend({
  categoryId: categoryIdSchema,
  listItemId: listItemIdSchema,
});

type ListsWithOrigin = Record<"essentials" | "free" | "goals", { listItemId?: string | null }[]>;

/**
 * Item de origem nas etapas: o mesmo item não repete dentro de um grupo. Se o tipo combina com o
 * grupo é conferido na action, junto com o dono (research R3).
 */
export function refineListItemIds(value: ListsWithOrigin, ctx: z.RefinementCtx): void {
  for (const group of ["essentials", "free", "goals"] as const) {
    const ids = value[group].map((item) => item.listItemId).filter((id): id is string => Boolean(id));
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: [group], message: "validation.idInvalid" });
    }
  }
}

/**
 * Meta: categoria opcional. Leva o item de origem e o "Total" gravado (feature 023, R5), que pode
 * continuar sem origem quando o item foi excluído.
 */
export const coupleGoalItemSchema = plannedItemSchema.extend({
  categoryId: categoryIdSchema.nullable(),
  listItemId: listItemIdSchema,
  listItemTotalCents: amountCentsSchema.nullable().optional(),
});

/** Mês do planejamento: sempre o dia 1 ("YYYY-MM-01"). */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-01$/, "validation.idInvalid");

const personIncomeSchema = z.object({
  userId: z.uuid("validation.idInvalid"),
  incomes: z.array(plannedItemSchema).max(MAX_ITEMS_PER_LIST),
});

/** Etapa Receita: as duas pessoas do casal; a soma das rendas precisa ser maior que zero. */
export const incomeStepSchema = z
  .object({
    month: monthSchema,
    people: z.array(personIncomeSchema).length(2),
  })
  .superRefine((value, ctx) => {
    const hasIncome = value.people.some((person) => person.incomes.length > 0);
    if (!hasIncome) {
      ctx.addIssue({
        code: "custom",
        path: ["incomes"],
        message: "couplePlanning.errors.incomeRequired",
      });
    }
  });

/** Etapa Gastos planejados: listas vazias são aceitas. */
export const expensesStepSchema = z
  .object({
    month: monthSchema,
    essentials: z.array(coupleExpenseItemSchema).max(MAX_ITEMS_PER_LIST),
    free: z.array(coupleExpenseItemSchema).max(MAX_ITEMS_PER_LIST),
    goals: z.array(coupleGoalItemSchema).max(MAX_ITEMS_PER_LIST),
  })
  .superRefine(refineListItemIds);

/** Confirmação: só o mês que a tela mostrou. */
export const confirmStepSchema = z.object({ month: monthSchema });

/** Grupos editáveis item a item na aba Casal do Planejamento (feature 015, research R13). */
export const COUPLE_PLANNED_GROUPS = ["essentials", "free", "goals"] as const;
export type CouplePlannedGroup = (typeof COUPLE_PLANNED_GROUPS)[number];
const groupSchema = z.enum(COUPLE_PLANNED_GROUPS);

/** Item novo: categoria obrigatória em essenciais e livres, opcional em metas. */
export const couplePlannedItemCreateSchema = z
  .object({
    month: monthSchema,
    group: groupSchema,
    name: nameSchema,
    amountCents: amountCentsSchema,
    categoryId: categoryIdSchema.nullable(),
    // Só nas metas; em essenciais e livres a origem chega por addListItemToPlanning
    listItemId: listItemIdSchema,
  })
  .superRefine((value, ctx) => {
    if (value.group !== "goals" && value.listItemId) {
      ctx.addIssue({ code: "custom", path: ["listItemId"], message: "validation.idInvalid" });
    }
    if (value.group !== "goals" && value.categoryId === null) {
      ctx.addIssue({ code: "custom", path: ["categoryId"], message: "validation.categoryRequired" });
    }
  });

/** Edição de um item: só nome e valor mudam (como no fluxo). */
export const couplePlannedItemUpdateSchema = z.object({
  month: monthSchema,
  group: groupSchema,
  id: z.uuid("validation.idInvalid"),
  name: nameSchema,
  amountCents: amountCentsSchema,
});

export const couplePlannedItemDeleteSchema = z.object({
  month: monthSchema,
  group: groupSchema,
  id: z.uuid("validation.idInvalid"),
});

/** Como a categoria entra no formulário de adicionar um item. */
export type ItemCategoryMode = "none" | "required" | "optional";

/**
 * Formulário de adicionar/editar um item: o valor é o texto digitado, convertido em centavos.
 * Sem categoria (ganhos), categoria obrigatória (gastos) ou opcional (metas); no opcional, o
 * formulário guarda texto vazio ou "none" para "sem categoria".
 */
export function itemFormSchema(locale: Locale, category: ItemCategoryMode = "none") {
  const base = { name: nameSchema, amount: createAmountSchema(locale) };
  if (category === "required") return z.object({ ...base, categoryId: categoryIdSchema });
  if (category === "optional") return z.object({ ...base, categoryId: z.string().optional() });
  return z.object(base);
}

/** Valor do campo que representa "sem categoria" no seletor opcional (metas). */
export const NO_CATEGORY_VALUE = "none";

export type PlannedItem = z.infer<typeof plannedItemSchema>;
export type CoupleExpenseItem = z.infer<typeof coupleExpenseItemSchema>;
export type CoupleGoalItem = z.infer<typeof coupleGoalItemSchema>;
export type IncomeStepInput = z.input<typeof incomeStepSchema>;
export type ExpensesStepInput = z.input<typeof expensesStepSchema>;
export type ConfirmStepInput = z.input<typeof confirmStepSchema>;
export type CouplePlannedItemCreateInput = z.input<typeof couplePlannedItemCreateSchema>;
export type CouplePlannedItemUpdateInput = z.input<typeof couplePlannedItemUpdateSchema>;
export type CouplePlannedItemDeleteInput = z.input<typeof couplePlannedItemDeleteSchema>;
