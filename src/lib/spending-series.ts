import { buildCumulativeSeries, type SeriesPoint } from "@/lib/spending";

// Série acumulada por chave (parte, pessoa, "juntos"...): a Home individual e a do casal usam o
// mesmo gráfico (feature 014, research R5). Funções puras, em centavos inteiros.

export type KeyedSpending<K extends string> = { key: K; amountCents: number; spentOn: string };

/**
 * Uma série por chave. O último dia exibido é o maior entre `endDate` e o dia do último gasto de
 * qualquer chave, igual para todas, para as linhas terminarem juntas. Chave sem gasto fica em 0.
 */
export function buildCumulativeSeriesByKey<K extends string>(
  items: KeyedSpending<K>[],
  keys: readonly K[],
  endDate: string,
): Record<K, SeriesPoint[]> {
  // Um gasto "fantasma" de valor 0 no dia mais distante alinha o fim de todas as séries
  const lastSpentOn = items.reduce((last, entry) => (entry.spentOn > last ? entry.spentOn : last), endDate);
  const result = {} as Record<K, SeriesPoint[]>;
  for (const key of keys) {
    const own = items
      .filter((entry) => entry.key === key)
      .map((entry) => ({ amountCents: entry.amountCents, categoryId: "", spentOn: entry.spentOn }));
    own.push({ amountCents: 0, categoryId: "", spentOn: lastSpentOn });
    result[key] = buildCumulativeSeries(own, endDate);
  }
  return result;
}
