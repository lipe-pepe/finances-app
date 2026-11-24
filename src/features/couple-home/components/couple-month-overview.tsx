"use client";
// Client Component: a pessoa ativa filtra o painel no navegador e o gráfico (Recharts) é desenhado
// no navegador.

import { useMemo } from "react";
import {
  SeriesUsageBar,
  type UsageLegendOnly,
  type UsageSeries,
} from "@/features/control/components/series-usage-bar";
import { SpendingSummary } from "@/features/control/components/spending-summary";
import { CouplePeopleChart } from "@/features/couple-home/components/couple-people-chart";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { useI18n } from "@/i18n/i18n-provider";
import {
  USER_COLOR_BG_CLASSES,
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

  const spentBy = useMemo(() => {
    const totals = Object.fromEntries(
      [...people.map((person) => person.userId), TOGETHER_KEY].map((key) => [key, 0]),
    ) as Record<string, number>;
    for (const expense of expenses) {
      totals[expense.userId] += expense.amountCents;
      totals[TOGETHER_KEY] += expense.amountCents;
    }
    return totals;
  }, [people, expenses]);

  const activePerson = people.find((person) => person.userId === activeUserId) ?? null;

  const usageSeries: UsageSeries[] = people.map((person) => ({
    key: person.userId,
    label: person.firstName,
    dotClass: USER_COLOR_BG_CLASSES[person.color],
    percent: person.percent,
    spentCents: spentBy[person.userId],
    toggleLabel: t("couple.home.toggle", {
      name: person.firstName,
      percentage: person.percent,
      spent: i18n.formatMoney(spentBy[person.userId]),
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
      spent: i18n.formatMoney(spentBy[TOGETHER_KEY]),
    }),
    tooltip: t("couple.home.tooltip", { name: t("couple.home.together"), percentage: 100 }),
    pressed: activePerson === null,
  };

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
        spentCents={spentBy[activePerson ? activePerson.userId : TOGETHER_KEY]}
      />
      <CouplePeopleChart
        people={people}
        togetherLimitCents={togetherLimitCents}
        expenses={expenses}
        endDate={endDate}
        monthLabel={monthLabel}
        activeUserId={activeUserId}
      />
    </>
  );
}
