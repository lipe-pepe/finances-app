import { z } from "zod";

// Divisão da receita: porcentagem inteira (0–100) destinada ao Momento Presente
export const allocationSchema = z.object({
  essentialPercentage: z
    .number({ error: "validation.percentageInvalid" })
    .int("validation.percentageInteger")
    .min(0, "validation.percentageMin")
    .max(100, "validation.percentageMax"),
});

export type AllocationInput = z.input<typeof allocationSchema>;

// Divisão do Momento Presente (feature 006): Educação e Livre em porcentagens inteiras da Receita.
// Gastos Essenciais é derivado; a soma Educação + Livre ≤ Momento Presente é validada na action.
const partPercentageSchema = z
  .number({ error: "validation.percentageInvalid" })
  .int("validation.percentageInvalid")
  .min(0, "validation.percentageInvalid");

export const PRESENT_SPLIT_EXCEEDED_MESSAGE = "validation.presentSplitExceeded";

export const presentSplitSchema = z.object({
  educationPercentage: partPercentageSchema,
  freePercentage: partPercentageSchema,
});

export type PresentSplitInput = z.input<typeof presentSplitSchema>;
