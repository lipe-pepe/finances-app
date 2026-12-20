import { z } from "zod";

// Preferência dos emails de fechamento do mês (feature 026, contracts/endpoints.md §4).

export const closingEmailsPreferenceSchema = z.object({
  enabled: z.boolean({ error: "errors.generic" }),
});

export type ClosingEmailsPreferenceInput = z.input<typeof closingEmailsPreferenceSchema>;
