"use client";
// Client Component: o Recharts mede o layout e desenha o gráfico no navegador.

import { useId, useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { useI18n } from "@/i18n/i18n-provider";

/** Uma curva do gráfico: uma parte do Momento Presente, uma pessoa ou Juntos. */
export type ChartSeries = {
  key: string;
  /** Nome na legenda e no tooltip (uma pessoa sempre aparece com o primeiro nome) */
  label: string;
  /** Cor do traço, como `var(--token)` */
  stroke: string;
  /** Classe de borda com a mesma cor, para a legenda */
  borderClass: string;
  limitCents: number;
  /** Contorno do traço, para cores sem contraste suficiente (feature 024) */
  edgeStroke?: string;
  /** Frase do resumo em texto: "<nome>: gasto acumulado de X de um limite de Y." */
  summary: string;
};

export type ChartPoint = { day: number } & Record<string, number | null>;

type SeriesChartProps = {
  points: ChartPoint[];
  /** Séries exibidas: várias (linhas) ou uma só (área preenchida) */
  series: ChartSeries[];
  monthLabel: string;
};

/**
 * Gasto acumulado por dia de cada série, com a linha de limite tracejada na mesma cor (feature 006,
 * FR-017–FR-019; generalizado na 014). Com uma série só, a curva é uma área preenchida. O gráfico é
 * uma imagem para tecnologias assistivas, nomeada pelo resumo textual (FR-020); por isso a camada
 * de navegação por teclado do Recharts não é usada.
 */
export function SeriesChart({ points, series, monthLabel }: SeriesChartProps) {
  const i18n = useI18n();
  const { t, formatMoney } = i18n;
  const captionId = useId();
  const chartConfig = useMemo(
    () =>
      Object.fromEntries(
        series.map((item) => [item.key, { label: item.label, color: item.stroke }]),
      ) satisfies ChartConfig,
    [series],
  );
  const labels = useMemo(
    () => Object.fromEntries(series.map((item) => [item.key, item.label])),
    [series],
  );
  const single = series.length === 1;
  const maxLimit = Math.max(0, ...series.map((item) => item.limitCents));
  const summary = [monthLabel, ...series.map((item) => item.summary)].join(". ");

  return (
    <figure className="flex flex-col gap-3">
      <div role="img" aria-labelledby={captionId}>
        <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
          <ComposedChart data={points} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={80}
              tickFormatter={(value: number) => formatMoney(value)}
              domain={[0, (dataMax: number) => Math.max(dataMax, maxLimit)]}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) =>
                    t("control.chartDay", { day: payload?.[0]?.payload?.day ?? "" })
                  }
                  formatter={(value, name) =>
                    `${labels[String(name)] ?? t("control.summary.spent")}: ${formatMoney(Number(value))}`
                  }
                />
              }
            />
            {/* O contorno é uma linha mais larga por baixo, fora da legenda e do tooltip */}
            {series.map(
              (item) =>
                item.edgeStroke && (
                  <ReferenceLine
                    key={`limit-edge-${item.key}`}
                    y={item.limitCents}
                    stroke={item.edgeStroke}
                    strokeWidth={3.5}
                    strokeDasharray="6 5"
                  />
                ),
            )}
            {series.map(
              (item) =>
                item.edgeStroke && (
                  <Line
                    key={`edge-${item.key}`}
                    dataKey={item.key}
                    name={`edge-${item.key}`}
                    type="stepAfter"
                    stroke={item.edgeStroke}
                    strokeWidth={4.5}
                    dot={false}
                    activeDot={false}
                    legendType="none"
                    tooltipType="none"
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                ),
            )}
            {series.map((item) => (
              <ReferenceLine
                key={`limit-${item.key}`}
                y={item.limitCents}
                stroke={item.stroke}
                strokeWidth={1.5}
                strokeDasharray="6 5"
              />
            ))}
            {series.map((item) =>
              single ? (
                <Area
                  key={item.key}
                  dataKey={item.key}
                  type="stepAfter"
                  stroke={item.stroke}
                  strokeWidth={2.5}
                  fill={item.stroke}
                  fillOpacity={0.15}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={item.key}
                  dataKey={item.key}
                  type="stepAfter"
                  stroke={item.stroke}
                  strokeWidth={2.5}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              ),
            )}
          </ComposedChart>
        </ChartContainer>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
        {series.map((item) => (
          <li key={item.key} data-testid={`chart-legend-${item.key}`} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`w-4 border-t-4 ${item.borderClass}`}
              style={item.edgeStroke ? { outline: `1px solid ${item.edgeStroke}` } : undefined}
            />
            <span className="font-medium text-foreground">{item.label}</span>
            <span
              aria-hidden="true"
              className={`w-4 border-t-2 border-dashed ${item.borderClass}`}
              style={item.edgeStroke ? { borderColor: item.edgeStroke } : undefined}
            />
            <span>
              {t("control.chartLimit")} {formatMoney(item.limitCents)}
            </span>
          </li>
        ))}
      </ul>
      <figcaption id={captionId} className="sr-only">
        {summary}
      </figcaption>
    </figure>
  );
}
