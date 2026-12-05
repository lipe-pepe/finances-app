import { z } from "zod";
import {
  MAX_ITEMS_PER_LIST,
  coupleExpenseItemSchema,
  coupleGoalItemSchema,
  monthSchema,
  plannedItemSchema,
  refineExpenseWishIds,
} from "@/features/couple-planning/schemas";
import { PRESENT_SPLIT_EXCEEDED_MESSAGE, allocationSchema } from "@/features/allocation/schemas";

// Schemas das etapas do planejamento individual (feature 015), usados no cliente (formulários) e
// repetidos no servidor (Server Actions). Reaproveitam os itens do fluxo do casal; as mensagens
// são chaves do dicionário.

const presentPercentageSchema = allocationSchema.shape.essentialPercentage;
const freePercentageSchema = z
  .number({ error: "validation.percentageInvalid" })
  .int("validation.percentageInvalid")
  .min(0, "validation.percentageInvalid");

/**
 * Etapa Receita: os ganhos do usuário e a divisão (Momento Presente e Livre). Exige ao menos um
 * ganho (FR-009) e Livre dentro do Momento Presente.
 */
export const personalIncomeStepSchema = z
  .object({
    month: monthSchema,
    incomes: z.array(plannedItemSchema).max(MAX_ITEMS_PER_LIST),
    presentPercentage: presentPercentageSchema,
    freePercentage: freePercentageSchema,
  })
  .superRefine((value, ctx) => {
    if (value.incomes.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["incomes"],
        message: "personalPlanning.errors.incomeRequired",
      });
    }
    if (value.freePercentage > value.presentPercentage) {
      ctx.addIssue({
        code: "custom",
        path: ["freePercentage"],
        message: PRESENT_SPLIT_EXCEEDED_MESSAGE,
      });
    }
  });

/** Etapa Gastos planejados: essenciais e livres com categoria; metas com categoria opcional. */
export const personalExpensesStepSchema = z
  .object({
    month: monthSchema,
    essentials: z.array(coupleExpenseItemSchema).max(MAX_ITEMS_PER_LIST),
    free: z.array(coupleExpenseItemSchema).max(MAX_ITEMS_PER_LIST),
    goals: z.array(coupleGoalItemSchema).max(MAX_ITEMS_PER_LIST),
  })
  // Desejo de origem só nos gastos livres e sem repetir (feature 021)
  .superRefine(refineExpenseWishIds);

/** Confirmação: só o mês que a tela mostrou. */
export const confirmPersonalPlanningSchema = z.object({ month: monthSchema });

export type PersonalIncomeStepInput = z.input<typeof personalIncomeStepSchema>;
export type PersonalExpensesStepInput = z.input<typeof personalExpensesStepSchema>;
export type ConfirmPersonalPlanningInput = z.input<typeof confirmPersonalPlanningSchema>;
