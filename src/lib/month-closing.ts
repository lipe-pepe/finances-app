// Regras puras do Fechamento do mês (feature 025, research R4 e R6). Sem diretiva: servem ao
// servidor e ao cliente.

export type ClosingResult = {
  kind: "saved" | "exact" | "over";
  /** Quanto sobrou ("saved") ou passou ("over"); 0 em "exact" */
  amountCents: number;
  plannedCents: number;
  spentCents: number;
  /** Gasto ÷ planejado em %, arredondado; null com planejado zero (a tela mostra "—") */
  usedPercent: number | null;
};

export function computeClosingResult(input: {
  plannedCents: number;
  spentCents: number;
}): ClosingResult {
  const { plannedCents, spentCents } = input;
  const usedPercent = plannedCents > 0 ? Math.round((spentCents / plannedCents) * 100) : null;
  const delta = plannedCents - spentCents;
  const kind = delta > 0 ? "saved" : delta === 0 ? "exact" : "over";
  return { kind, amountCents: Math.abs(delta), plannedCents, spentCents, usedPercent };
}

/**
 * A Home da aba abre no Fechamento do mês anterior quando o mês anterior foi confirmado, o mês
 * atual ainda não e a pessoa não dispensou a faixa (FR-023).
 */
export function shouldOpenClosing(input: {
  previousConfirmed: boolean;
  currentConfirmed: boolean;
  dismissed: boolean;
}): boolean {
  return input.previousConfirmed && !input.currentConfirmed && !input.dismissed;
}

/** Mês que a aba mostra ao abrir: o anterior com o Fechamento automático, senão o corrente. */
export function pickInitialMonth(input: {
  autoClosing: boolean;
  previousMonth: string;
  currentMonth: string;
}): string {
  return input.autoClosing ? input.previousMonth : input.currentMonth;
}

/** Dados da Home no servidor para o Fechamento do começo do mês (data-model.md, `HomeClosingFlags`). */
export type HomeClosingFlags = {
  /** Mês anterior ao corrente, "YYYY-MM-01" */
  previousMonth: string;
  /** `shouldOpenClosing` por aba (FR-023) */
  autoClosing: { individual: boolean; couple: boolean };
  /** O mês corrente já está planejado na aba (FR-030) */
  currentPlanned: { individual: boolean; couple: boolean };
};

const REQUESTED_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Mês pedido em `?month=YYYY-MM` na Home (feature 026, botão "Ver fechamento" dos emails): devolve
 * "YYYY-MM-01" só se for um mês fechado da lista do select. Valor inválido, fora da lista, o mês
 * corrente ou um mês futuro → `null`, e a Home abre como sempre.
 */
export function parseRequestedClosingMonth(
  value: string | string[] | undefined,
  months: readonly string[],
  currentMonth: string,
): string | null {
  if (typeof value !== "string" || !REQUESTED_MONTH_PATTERN.test(value)) return null;
  const month = `${value}-01`;
  // Strings ISO "YYYY-MM-01" comparam na ordem cronológica
  return months.includes(month) && month < currentMonth ? month : null;
}
