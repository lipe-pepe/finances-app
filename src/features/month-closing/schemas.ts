import { z } from "zod";
import { isValidCalendarDate } from "@/lib/calendar";

// Entradas das actions do Fechamento (feature 025). A validação é repetida no servidor.

/** Mês como "YYYY-MM-01" com data de calendário válida. */
export const closingMonthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-01$/)
  .refine(isValidCalendarDate);

export const settlementInputSchema = z.object({ month: closingMonthSchema });

export const closingViewSchema = z.enum(["individual", "couple"]);

export const dismissInputSchema = z.object({ month: closingMonthSchema, view: closingViewSchema });

export type SettlementInput = z.infer<typeof settlementInputSchema>;
export type DismissInput = z.infer<typeof dismissInputSchema>;
