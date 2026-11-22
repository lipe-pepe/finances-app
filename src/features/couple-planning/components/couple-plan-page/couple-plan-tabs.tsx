"use client";
// Client Component: as abas são interativas (seleção, foco por teclado) e a troca de aba atualiza
// o endereço no navegador sem recarregar (?tab=), como na página Planejamento.

import { Tabs as TabsPrimitive } from "radix-ui";
import { useState } from "react";
import { CouplePlanGroup } from "@/features/couple-planning/components/couple-plan-page/couple-plan-group";
import { MomentCard } from "@/features/couple-planning/components/moment-card";
import type { CouplePlanPageData } from "@/features/couple-planning/queries";
import { SummaryTabCard } from "@/features/planning/components/summary-tab-card";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLAN_PAGE_PATH } from "@/lib/app-routes";
import { PLANNING_TAB_PARAM } from "@/lib/planning-tab";

/** A página do casal não tem a aba Receita: só os dois momentos. */
export const COUPLE_PLAN_TABS = ["present", "future"] as const;
export type CouplePlanTab = (typeof COUPLE_PLAN_TABS)[number];

/** Aba inicial a partir de `?tab=`; qualquer valor que não seja `future` abre o Momento Presente. */
export function parseCouplePlanTab(value: string | string[] | undefined): CouplePlanTab {
  return value === "future" ? "future" : "present";
}

type CouplePlanTabsProps = {
  initialTab: CouplePlanTab;
  data: CouplePlanPageData;
};

/**
 * Abas Momento Presente e Momento Futuro da página livre do casal (feature 015, FR-015c), com os
 * mesmos cartões de resumo da página Planejamento e um grupo editável por item.
 */
export function CouplePlanTabs({ initialTab, data }: CouplePlanTabsProps) {
  const { t, formatMoney } = useI18n();
  const localizedPath = useLocalizedPath();
  const [tab, setTab] = useState<CouplePlanTab>(initialTab);

  function handleTabChange(value: string) {
    const next = parseCouplePlanTab(value);
    setTab(next);
    // replaceState: atualiza o endereço sem recarregar e sem nova entrada no histórico
    window.history.replaceState(
      null,
      "",
      next === "present"
        ? localizedPath(COUPLE_PLAN_PAGE_PATH)
        : `${localizedPath(COUPLE_PLAN_PAGE_PATH)}?${PLANNING_TAB_PARAM}=${next}`,
    );
  }

  const cards: Record<CouplePlanTab, { label: string; amount: string; summary: string }> = {
    present: {
      label: t("couplePlanPage.present"),
      amount: formatMoney(data.essentialsCents + data.freeCents),
      summary: t("couplePlanPage.presentSummary"),
    },
    future: {
      label: t("couplePlanPage.future"),
      amount: formatMoney(data.goalsCents),
      summary: t("couplePlanPage.futureSummary"),
    },
  };

  return (
    <TabsPrimitive.Root
      value={tab}
      onValueChange={handleTabChange}
      data-section={tab}
      className="flex flex-col gap-9"
    >
      <TabsPrimitive.List aria-label={t("couplePlanPage.tabsLabel")} className="grid grid-cols-1 gap-3 tablet:grid-cols-2">
        {COUPLE_PLAN_TABS.map((value) => (
          <SummaryTabCard
            key={value}
            value={value}
            part={value}
            selected={value === tab}
            alert={false}
            {...cards[value]}
          />
        ))}
      </TabsPrimitive.List>
      <TabsPrimitive.Content value="present" className="mx-auto flex w-full max-w-3xl flex-col gap-9 outline-none">
        <MomentCard
          tone="present"
          title={t("couplePlanning.expenses.presentTitle")}
          description={t("couplePlanning.expenses.presentDescription")}
        >
          <CouplePlanGroup
            month={data.month}
            group="essentials"
            title={t("couplePlanning.expenses.essentials")}
            dotClass="bg-part-essentials"
            nameLabel={t("couplePlanning.expenses.itemName")}
            categoryMode="required"
            categories={data.categories}
            items={data.essentials}
            emptyMessage={t("couplePlanning.expenses.essentialsEmpty")}
            totalLabel={t("couplePlanning.expenses.essentialsTotal")}
          />
          <CouplePlanGroup
            month={data.month}
            group="free"
            title={t("couplePlanning.expenses.free")}
            dotClass="bg-part-free"
            nameLabel={t("couplePlanning.expenses.itemName")}
            categoryMode="required"
            categories={data.categories}
            items={data.free}
            emptyMessage={t("couplePlanning.expenses.freeEmpty")}
            totalLabel={t("couplePlanning.expenses.freeTotal")}
          />
        </MomentCard>
      </TabsPrimitive.Content>
      <TabsPrimitive.Content value="future" className="mx-auto flex w-full max-w-3xl flex-col gap-9 outline-none">
        <MomentCard
          tone="future"
          title={t("couplePlanning.expenses.futureTitle")}
          description={t("couplePlanning.expenses.futureDescription")}
        >
          <CouplePlanGroup
            month={data.month}
            group="goals"
            title={t("couplePlanning.expenses.goals")}
            dotClass="bg-future"
            nameLabel={t("couplePlanning.expenses.goalName")}
            categoryMode="optional"
            categories={data.categories}
            items={data.goals}
            emptyMessage={t("couplePlanning.expenses.goalsEmpty")}
            totalLabel={t("couplePlanning.expenses.goalsTotal")}
          />
        </MomentCard>
      </TabsPrimitive.Content>
    </TabsPrimitive.Root>
  );
}
