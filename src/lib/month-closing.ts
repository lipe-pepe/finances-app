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
