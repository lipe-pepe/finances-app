"use client";
// Client Component: a parte ativa (controlada pelo pai) filtra o painel no navegador e o gráfico
// (Recharts) é desenhado no navegador.

import { useMemo, type ReactNode } from "react";
import { PartUsageBar } from "@/features/control/components/part-usage-bar";
import { SpendingChart } from "@/features/control/components/spending-chart";
import { SpendingSummary } from "@/features/control/components/spending-summary";
import type { ActualExpenseItem } from "@/features/control/queries";
import type { PercentBase } from "@/lib/part-labels";
import {
  PRESENT_PARTS,
  buildPartSeries,
  sumByPart,
  type PartCents,
  type PartPercentages,
  type PresentPart,
} from "@/lib/present-parts";
import { ALL_CATEGORIES, filterActualExpenses, sumActualCents } from "@/lib/spending";

type MonthOverviewProps = {
  /** Gastos realizados do mês, já filtrados pela categoria (o Controle filtra; a Home não) */
  actualExpenses: ActualExpenseItem[];
  /** Último dia do gráfico: hoje no mês atual, o último dia do mês num mês fechado */
  endDate: string;
  monthLabel: string;
  partPercentages: PartPercentages;
  /** Base dos textos de porcentagem das partes (padrão: Receita; o casal usa o limite) */
  percentBase?: PercentBase;
  presentLimitCents: number;
  partLimitCents: PartCents;
  activePart: PresentPart | null;
  onTogglePart: (part: PresentPart) => void;
  /** Mostra a linha "Tudo" no gráfico (Controle; a Home não passa) */
  showTotal?: boolean;
  /** Gráfico próprio no lugar do `SpendingChart` (Controle do casal) */
  chart?: ReactNode;
};

/**
 * Painel do mês (features 003, 006 e 007): barra de uso por parte, Disponível, Gasto, Limite, Usado
 * e o gráfico de gasto acumulado com o limite de cada parte. Compartilhado pelo Controle e pela
 * Home (feature 009), para os dois mostrarem exatamente os mesmos números.
 */
export function MonthOverview({
  actualExpenses,
  endDate,
  monthLabel,
  partPercentages,
  percentBase,
  presentLimitCents,
  partLimitCents,
  activePart,
  onTogglePart,
  showTotal,
  chart,
}: MonthOverviewProps) {
  const view = useMemo(() => {
    const items = filterActualExpenses(actualExpenses, { category: ALL_CATEGORIES, part: activePart });
    return {
      spentByPart: sumByPart(actualExpenses),
      spentCents: sumActualCents(items),
      limitCents: activePart ? partLimitCents[activePart] : presentLimitCents,
      series: buildPartSeries(actualExpenses, endDate),
    };
  }, [actualExpenses, activePart, partLimitCents, presentLimitCents, endDate]);

  return (
    <>
      <PartUsageBar
        spentByPart={view.spentByPart}
        limitCents={presentLimitCents}
        percentages={partPercentages}
        percentBase={percentBase}
        activePart={activePart}
        onToggle={onTogglePart}
      />
      <SpendingSummary limitCents={view.limitCents} spentCents={view.spentCents} />
      {chart ?? (
        <SpendingChart
          series={view.series}
          parts={activePart ? [activePart] : PRESENT_PARTS}
          limits={partLimitCents}
          monthLabel={monthLabel}
          showTotal={showTotal}
        />
      )}
    </>
  );
}
