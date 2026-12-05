import { z } from "zod";

// Schema do formulário "Divisão do casal" (feature 020), usado no cliente (React Hook Form) e
// repetido no servidor (saveCoupleSplit). As mensagens são chaves do dicionário.

export const COUPLE_SPLIT_MODES = ["equal", "proportional", "custom"] as const;

/**
 * `leftPercent` é a porcentagem da pessoa à esquerda do slider (quem convidou), inteira de 0 a 100.
 * Só é exigida e validada no modo personalizado; nos outros, é ignorada.
 */
export const coupleSplitSchema = z
  .object({
    mode: z.enum(COUPLE_SPLIT_MODES, { error: "validation.splitModeInvalid" }),
    leftPercent: z.unknown().optional(),
  })
  .transform((value, ctx) => {
    if (value.mode !== "custom") return { mode: value.mode };
    const percent = z.number().int().min(0).max(100).safeParse(value.leftPercent);
    if (!percent.success) {
      ctx.addIssue({ code: "custom", path: ["leftPercent"], message: "validation.splitPercentInvalid" });
      return z.NEVER;
    }
    return { mode: value.mode, leftPercent: percent.data };
  });

export type CoupleSplitInput = z.input<typeof coupleSplitSchema>;
export type CoupleSplitValues = z.output<typeof coupleSplitSchema>;
