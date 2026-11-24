import { calculatePlannedCents, sumCents } from "@/lib/planning";
import { buildCumulativeSeriesByKey } from "@/lib/spending-series";

// Partes do Momento Presente (feature 006): regras puras, porcentagens inteiras da Receita e
// valores em centavos. Ver specs/006-present-moment-parts/data-model.md.

export const PRESENT_PARTS = ["essentials", "free"] as const;
export type PresentPart = (typeof PRESENT_PARTS)[number];

/** Porcentagens da Receita por parte; a soma é a porcentagem do Momento Presente. */
export type PartPercentages = Record<PresentPart, number>;

/** Valores em centavos por parte. */
export type PartCents = Record<PresentPart, number>;

/** Ponto da série do gráfico: gasto acumulado de cada parte até o dia (null depois do último). */
export type PartSeriesPoint = { day: number } & Record<PresentPart, number | null>;

function emptyParts(): PartCents {
  return { essentials: 0, free: 0 };
}

/** Gastos Essenciais é derivado: Momento Presente − Livre (Educação saiu na feature 014). */
export function toPartPercentages(presentPercentage: number, freePercentage: number): PartPercentages {
  return { essentials: presentPercentage - freePercentage, free: freePercentage };
}

/**
 * Reajusta as partes para um novo total do Momento Presente mantendo a proporção (FR-008):
 * parte inteira de cada proporção + pontos restantes para a maior fração (empate na ordem das
 * partes). Total antigo zero → tudo em Gastos Essenciais.
 */
export function rescaleParts(parts: PartPercentages, newTotal: number): PartPercentages {
  const oldTotal = sumCents(PRESENT_PARTS.map((part) => parts[part]));
  if (oldTotal <= 0) {
    return { essentials: newTotal, free: 0 };
  }

  const exact = PRESENT_PARTS.map((part) => (parts[part] * newTotal) / oldTotal);
  const result = exact.map(Math.floor);
  let remaining = newTotal - sumCents(result);
  const order = PRESENT_PARTS.map((_, index) => index).sort(
    (a, b) => exact[b] - result[b] - (exact[a] - result[a]) || a - b,
  );
  for (const index of order) {
    if (remaining <= 0) break;
    result[index] += 1;
    remaining -= 1;
  }

  return { essentials: result[0], free: result[1] };
}

/** Thumb do slider [fim de Essenciais] → partes. */
export function splitFromThumbs([first]: number[], presentPercentage: number): PartPercentages {
  return { essentials: first, free: presentPercentage - first };
}

/** Partes → posição do único thumb do slider. */
export function thumbsFromSplit(parts: PartPercentages): [number] {
  return [parts.essentials];
}

/**
 * Valor de cada parte em centavos. Essenciais é arredondado ao centavo; Livre fica com a
 * diferença, para que a soma feche com o valor do Momento Presente (research R7).
 */
export function getPartCents(revenueCents: number, parts: PartPercentages): PartCents {
  const presentCents = calculatePlannedCents(revenueCents, parts.essentials + parts.free);
  const essentials = calculatePlannedCents(revenueCents, parts.essentials);
  return { essentials, free: presentCents - essentials };
}

/** Soma `amountCents` por parte. */
export function sumByPart(items: { part: PresentPart; amountCents: number }[]): PartCents {
  const totals = emptyParts();
  for (const item of items) {
    totals[item.part] += item.amountCents;
  }
  return totals;
}

type PartEntry = { part: PresentPart; amountCents: number; spentOn: string };

/** Gasto acumulado por dia de cada parte, com a mesma regra de dias da série única. */
export function buildPartSeries(items: PartEntry[], today: string): PartSeriesPoint[] {
  const byPart = buildCumulativeSeriesByKey(
    items.map((item) => ({ key: item.part, amountCents: item.amountCents, spentOn: item.spentOn })),
    PRESENT_PARTS,
    today,
  );
  return byPart.essentials.map((point, index) => ({
    day: point.day,
    essentials: point.spentCents,
    free: byPart.free[index].spentCents,
  }));
}

/** Ponto da série com a linha "Tudo" (feature 017): essenciais + livre. */
export type TotalSeriesPoint = PartSeriesPoint & { total: number | null };

/** Acrescenta `total` a cada ponto; null quando as duas partes são null, parte null conta 0. */
export function withTotalSeries(points: PartSeriesPoint[]): TotalSeriesPoint[] {
  return points.map((point) => ({
    ...point,
    total: point.essentials === null && point.free === null ? null : (point.essentials ?? 0) + (point.free ?? 0),
  }));
}

/**
 * Largura (%) de cada trecho da barra de uso: gasto da parte sobre o limite do Momento Presente.
 * Acima do limite (ou com limite zero), as larguras somam 100% mantendo a proporção (FR-024).
 */
export function getPartBarWidths(spentByPart: PartCents, limitCents: number): PartCents {
  const totalSpent = sumCents(PRESENT_PARTS.map((part) => spentByPart[part]));
  if (totalSpent <= 0) return emptyParts();
  const base = limitCents > 0 && totalSpent <= limitCents ? limitCents : totalSpent;
  const widths = emptyParts();
  for (const part of PRESENT_PARTS) {
    widths[part] = (spentByPart[part] / base) * 100;
  }
  return widths;
}

/** Converte um valor qualquer (ex.: lido do armazenamento) em parte; inválido → null. */
export function parsePresentPart(value: unknown): PresentPart | null {
  return typeof value === "string" && (PRESENT_PARTS as readonly string[]).includes(value)
    ? (value as PresentPart)
    : null;
}
