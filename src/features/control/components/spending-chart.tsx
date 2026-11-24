"use client";
// Client Component: usa o gráfico genérico, que o Recharts desenha no navegador.

import { SeriesChart, type ChartSeries } from "@/features/control/components/series-chart";
import { useI18n } from "@/i18n/i18n-provider";
import { partChartSummary, partName, seriesChartSummary } from "@/lib/part-labels";
import {
  PRESENT_PARTS,
  withTotalSeries,
  type PartCents,
  type PartSeriesPoint,
  type PresentPart,
} from "@/lib/present-parts";

/** Cor de cada parte (token do tema; laranja e roxo; Educação saiu na feature 014). */
const PART_STROKES: Record<PresentPart, string> = {
  essentials: "var(--part-essentials)",
  free: "var(--part-free)",
};

const PART_BORDER_CLASSES: Record<PresentPart, string> = {
  essentials: "border-part-essentials",
  free: "border-part-free",
};

type SpendingChartProps = {
  series: PartSeriesPoint[];
  /** Partes exibidas: as duas (sem parte ativa) ou só a parte ativa */
  parts: readonly PresentPart[];
  /** Limite de cada parte (valor da parte, independente da categoria) */
  limits: PartCents;
  monthLabel: string;
  /** Acrescenta a linha "Tudo" (essenciais + livre) quando as duas partes estão exibidas (feature 017) */
  showTotal?: boolean;
};

/** Último valor acumulado de uma parte na série (gasto do mês até hoje). */
function lastValue(series: PartSeriesPoint[], part: PresentPart): number {
  for (let index = series.length - 1; index >= 0; index -= 1) {
    const value = series[index][part];
    if (value !== null) return value;
  }
  return 0;
}

/**
 * Gasto acumulado por dia de cada parte, com a linha de limite tracejada da parte na mesma cor
 * (feature 006, FR-017–FR-019): a parte é só a configuração das séries do gráfico genérico.
 */
export function SpendingChart({ series, parts, limits, monthLabel, showTotal = false }: SpendingChartProps) {
  const i18n = useI18n();
  const chartSeries: ChartSeries[] = parts.map((part) => ({
    key: part,
    label: partName(i18n, part),
    stroke: PART_STROKES[part],
    borderClass: PART_BORDER_CLASSES[part],
    limitCents: limits[part],
    summary: partChartSummary(i18n, {
      part,
      spentCents: lastValue(series, part),
      limitCents: limits[part],
    }),
  }));
  const withTotal = showTotal && parts.length === PRESENT_PARTS.length;
  if (withTotal) {
    const totalLimitCents = limits.essentials + limits.free;
    chartSeries.push({
      key: "total",
      label: i18n.t("control.chart.total"),
      stroke: "var(--spending-total)",
      borderClass: "border-spending-total",
      limitCents: totalLimitCents,
      summary: seriesChartSummary(i18n, {
        label: i18n.t("control.chart.total"),
        spentCents: lastValue(series, "essentials") + lastValue(series, "free"),
        limitCents: totalLimitCents,
      }),
    });
  }
  return (
    <SeriesChart
      points={withTotal ? withTotalSeries(series) : series}
      series={chartSeries}
      monthLabel={monthLabel}
    />
  );
}
