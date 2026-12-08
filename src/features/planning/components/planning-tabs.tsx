"use client";
// Client Component: as abas são interativas (seleção, foco por teclado), a troca de aba atualiza
// o endereço no navegador sem recarregar e os cards acompanham o slider em tempo real.

import { Tabs as TabsPrimitive } from "radix-ui";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { useAllocation } from "@/features/allocation/components/allocation-provider";
import {
  SummaryTabCard,
  type PlanningPart,
} from "@/features/planning/components/summary-tab-card";
import { useOverBudget } from "@/features/planning/hooks/use-over-budget";
import { useI18n } from "@/i18n/i18n-provider";
import { getSectionPercentage, type PlanningSection } from "@/lib/planning";
import { incomeCountLabel, momentSummary, tabName } from "@/lib/planning-labels";
import {
  PLANNING_TABS,
  PLANNING_TAB_PARAM,
  parsePlanningTab,
  type PlanningTab,
} from "@/lib/planning-tab";
import { replaceSearchParam } from "@/lib/replace-search-param";
import { getUsageBarPercentage, getUsedPercentage } from "@/lib/spending";

type PlanningTabsProps = {
  revenueCents: number;
  incomeCount: number;
  expensesTotalCents: number;
  goalsTotalCents: number;
  /** Conteúdo de cada aba, renderizado no servidor */
  income: ReactNode;
  present: ReactNode;
  future: ReactNode;
};

// A aba do endereço (inglês) é também o nome da parte usado pelos tokens de cor
const PART_BY_TAB: Record<PlanningTab, PlanningPart> = {
  income: "income",
  present: "present",
  future: "future",
};

export function PlanningTabs({
  revenueCents,
  incomeCount,
  expensesTotalCents,
  goalsTotalCents,
  income,
  present,
  future,
}: PlanningTabsProps) {
  const i18n = useI18n();
  // A parte vem do endereço (?tab=), junto com a aba Casal ou Individual (feature 024)
  const tab = parsePlanningTab(useSearchParams().get(PLANNING_TAB_PARAM) ?? undefined);
  const { essentialPercentage } = useAllocation();
  const presentBudget = useOverBudget("expenses", revenueCents, expensesTotalCents);
  const futureBudget = useOverBudget("goals", revenueCents, goalsTotalCents);

  function handleTabChange(value: string) {
    replaceSearchParam(PLANNING_TAB_PARAM, parsePlanningTab(value));
  }

  function momentCard(section: PlanningSection, totalCents: number, budget: typeof presentBudget) {
    const used = getUsedPercentage(totalCents, budget.plannedCents);
    return {
      amount: i18n.formatMoney(budget.plannedCents),
      summary: momentSummary(
        i18n,
        section,
        getSectionPercentage(section, essentialPercentage),
        totalCents,
        used,
      ),
      usage: getUsageBarPercentage(used),
      alert: budget.isOver,
    };
  }

  const cards: Record<
    PlanningTab,
    { amount: string; summary: string; usage?: number; alert: boolean }
  > = {
    income: {
      amount: i18n.formatMoney(revenueCents),
      summary: incomeCountLabel(i18n, incomeCount),
      alert: false,
    },
    present: momentCard("expenses", expensesTotalCents, presentBudget),
    future: momentCard("goals", goalsTotalCents, futureBudget),
  };
  const contents: Record<PlanningTab, ReactNode> = { income, present, future };

  return (
    <TabsPrimitive.Root
      value={tab}
      onValueChange={handleTabChange}
      data-section={PART_BY_TAB[tab]}
      className="flex flex-col gap-9"
    >
      <TabsPrimitive.List
        aria-label={i18n.t("planning.tabsLabel")}
        className="grid grid-cols-1 gap-3 tablet:grid-cols-3"
      >
        {PLANNING_TABS.map((value) => (
          <SummaryTabCard
            key={value}
            value={value}
            part={PART_BY_TAB[value]}
            label={tabName(i18n, value)}
            selected={value === tab}
            {...cards[value]}
          />
        ))}
      </TabsPrimitive.List>
      {PLANNING_TABS.map((value) => (
        <TabsPrimitive.Content
          key={value}
          value={value}
          className="mx-auto flex w-full max-w-3xl flex-col gap-9 outline-none"
        >
          {contents[value]}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
