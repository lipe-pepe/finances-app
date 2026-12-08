"use client";
// Client Component: o gráfico (Recharts) é desenhado no navegador.

import { useMemo } from "react";
import { SeriesChart, type ChartSeries } from "@/features/control/components/series-chart";
import { useI18n } from "@/i18n/i18n-provider";
import { seriesChartSummary } from "@/lib/part-labels";
import { buildCumulativeSeriesByKey } from "@/lib/spending-series";
import {
  USER_COLOR_BORDER_CLASSES,
  USER_COLOR_EDGE_STROKES,
  USER_COLOR_STROKES, type UserColor,
} from "@/lib/user-color";

/** Chave de Juntos nas séries; nunca é um id de usuário. */
const TOGETHER_KEY = "together";

type CouplePeopleChartProps = {
  people: { userId: string; firstName: string; color: UserColor; limitCents: number }[];
  togetherLimitCents: number;
  expenses: { userId: string; amountCents: number; spentOn: string }[];
  /** Último dia do gráfico: hoje no mês atual, o último dia do mês num mês fechado */
  endDate: string;
  monthLabel: string;
  /** Pessoa que filtra o gráfico; null mostra as duas pessoas e Juntos */
  activeUserId: string | null;
};

/**
 * Gasto acumulado por dia de cada pessoa e de Juntos, com o limite de cada um (features 014 e 017).
 * É o mesmo gráfico na Home do casal e no Controle do casal, para os dois mostrarem os mesmos
 * limites e cores. A cor nunca aparece sozinha: o primeiro nome vai na legenda, no tooltip e no
 * resumo em texto.
 */
export function CouplePeopleChart({
  people,
  togetherLimitCents,
  expenses,
  endDate,
  monthLabel,
  activeUserId,
}: CouplePeopleChartProps) {
  const i18n = useI18n();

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
  const togetherLabel = i18n.t("couple.home.together");

  const personSeries = (person: (typeof people)[number]): ChartSeries => ({
    key: person.userId,
    label: person.firstName,
    stroke: USER_COLOR_STROKES[person.color],
    borderClass: USER_COLOR_BORDER_CLASSES[person.color],
    edgeStroke: USER_COLOR_EDGE_STROKES[person.color],
    limitCents: person.limitCents,
    summary: seriesChartSummary(i18n, {
      label: person.firstName,
      spentCents: view.spentBy[person.userId],
      limitCents: person.limitCents,
    }),
  });
  const togetherSeries: ChartSeries = {
    key: TOGETHER_KEY,
    label: togetherLabel,
    stroke: "var(--couple-together)",
    borderClass: "border-couple-together",
    limitCents: togetherLimitCents,
    summary: seriesChartSummary(i18n, {
      label: togetherLabel,
      spentCents: view.spentBy[TOGETHER_KEY],
      limitCents: togetherLimitCents,
    }),
  };
  const chartSeries = activePerson
    ? [personSeries(activePerson)]
    : [...people.map(personSeries), togetherSeries];

  return <SeriesChart points={view.points} series={chartSeries} monthLabel={monthLabel} />;
}
