"use client";
// Client Component: a pessoa ativa filtra o painel no navegador e o gráfico (Recharts) é desenhado
// no navegador.

import { useMemo } from "react";
import { SeriesChart, type ChartSeries } from "@/features/control/components/series-chart";
import {
  SeriesUsageBar,
  type UsageLegendOnly,
  type UsageSeries,
} from "@/features/control/components/series-usage-bar";
import { SpendingSummary } from "@/features/control/components/spending-summary";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { seriesChartSummary } from "@/lib/part-labels";
import { buildCumulativeSeriesByKey } from "@/lib/spending-series";
import {
  USER_COLOR_BG_CLASSES,
  USER_COLOR_BORDER_CLASSES,
  USER_COLOR_STROKES,
} from "@/lib/user-color";

/** Chave de Juntos nas séries; nunca é um id de usuário. */
const TOGETHER_KEY = "together";

type CoupleMonthOverviewProps = {
  data: Pick<CoupleHomeMonthData, "people" | "togetherLimitCents" | "expenses">;
  /** Último dia do gráfico: hoje no mês atual, o último dia do mês num mês fechado */
  endDate: string;
  monthLabel: string;
  /** Pessoa que filtra o painel; null mostra o casal (Juntos) */
  activeUserId: string | null;
  /** Escolhe a pessoa, ou null para voltar a Juntos */
  onSelect: (userId: string | null) => void;
};

/**
 * Painel do mês do casal (feature 014): barra de uso com as duas pessoas, Disponível, Gasto,
 * Limite, Usado e o gráfico acumulado com o limite de cada um. É o mesmo desenho da Home
 * individual; a pessoa e Juntos só configuram as séries. A cor nunca aparece sozinha: o primeiro
 * nome vai junto na legenda, no tooltip e no resumo em texto.
 */
export function CoupleMonthOverview({
  data,
  endDate,
  monthLabel,
  activeUserId,
  onSelect,
}: CoupleMonthOverviewProps) {
  const i18n = useI18n();
  const { t } = i18n;
  const { people, togetherLimitCents, expenses } = data;

  const view = useMemo(() => {
    const keys = [...people.map((person) => person.userId), TOGETHER_KEY];
    const spentBy = Object.fromEntries(keys.map((key) => [key, 0])) as Record<string, number>;
    for (const expense of expenses) {
      spentBy[expense.userId] += expense.amountCents;
      spentBy[TOGETHER_KEY] += expense.amountCents;
    }
    const byKey = buildCumulativeSeriesByKey(
      expenses.flatMap((expense) => [
        { key: expense.userId, amountCents: expense.amountCents, spentOn: expense.spentOn },
        { key: TOGETHER_KEY, amountCents: expense.amountCents, spentOn: expense.spentOn },
      ]),
      keys,
      endDate,
    );
    const points = byKey[TOGETHER_KEY].map((point, index) => ({
      day: point.day,
      ...Object.fromEntries(keys.map((key) => [key, byKey[key][index].spentCents])),
    }));
    return { spentBy, points };
  }, [people, expenses, endDate]);

  const activePerson = people.find((person) => person.userId === activeUserId) ?? null;

  const usageSeries: UsageSeries[] = people.map((person) => ({
    key: person.userId,
    label: person.firstName,
    dotClass: USER_COLOR_BG_CLASSES[person.color],
    percent: person.percent,
    spentCents: view.spentBy[person.userId],
    toggleLabel: t("couple.home.toggle", {
      name: person.firstName,
      percentage: person.percent,
      spent: i18n.formatMoney(view.spentBy[person.userId]),
    }),
    tooltip: t("couple.home.tooltip", { name: person.firstName, percentage: person.percent }),
  }));
  const together: UsageLegendOnly = {
    key: TOGETHER_KEY,
    label: t("couple.home.together"),
    dotClass: "bg-couple-together",
    percent: 100,
    toggleLabel: t("couple.home.toggle", {
      name: t("couple.home.together"),
      percentage: 100,
      spent: i18n.formatMoney(view.spentBy[TOGETHER_KEY]),
    }),
    tooltip: t("couple.home.tooltip", { name: t("couple.home.together"), percentage: 100 }),
    pressed: activePerson === null,
  };

  const personSeries = (person: (typeof people)[number]): ChartSeries => ({
    key: person.userId,
    label: person.firstName,
    stroke: USER_COLOR_STROKES[person.color],
    borderClass: USER_COLOR_BORDER_CLASSES[person.color],
    limitCents: person.limitCents,
    summary: seriesChartSummary(i18n, {
      label: person.firstName,
      spentCents: view.spentBy[person.userId],
      limitCents: person.limitCents,
    }),
  });
  const togetherSeries: ChartSeries = {
    key: TOGETHER_KEY,
    label: together.label,
    stroke: "var(--couple-together)",
    borderClass: "border-couple-together",
    limitCents: togetherLimitCents,
    summary: seriesChartSummary(i18n, {
      label: together.label,
      spentCents: view.spentBy[TOGETHER_KEY],
      limitCents: togetherLimitCents,
    }),
  };
  const chartSeries = activePerson
    ? [personSeries(activePerson)]
    : [...people.map(personSeries), togetherSeries];

  function toggle(key: string) {
    // Tocar na pessoa ativa ou em Juntos volta ao casal
    onSelect(key === TOGETHER_KEY || key === activeUserId ? null : key);
  }

  return (
    <>
      <SeriesUsageBar
        series={usageSeries}
        totalLimitCents={togetherLimitCents}
        active={activeUserId}
        onToggle={toggle}
        groupLabel={t("couple.home.peopleLabel")}
        together={together}
      />
      <SpendingSummary
        limitCents={activePerson ? activePerson.limitCents : togetherLimitCents}
        spentCents={view.spentBy[activePerson ? activePerson.userId : TOGETHER_KEY]}
      />
      <SeriesChart points={view.points} series={chartSeries} monthLabel={monthLabel} />
    </>
  );
}
