"use client";
// Client Component: guarda quem pagou, a categoria e a parte ativa e filtra os gastos do mês no
// navegador, sem ida ao servidor a cada troca (feature 016, FR-010a; mesmo padrão do Controle).

import { useId, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { SpendingChart } from "@/features/control/components/spending-chart";
import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import { MonthOverview } from "@/features/control/components/month-overview";
import { CoupleChartViewToggle } from "@/features/couple-control/components/couple-chart-view-toggle";
import { PayerFilter } from "@/features/couple-control/components/payer-filter";
import { CouplePeopleChart } from "@/features/couple-home/components/couple-people-chart";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { useLocaleSwitchCarry } from "@/i18n/locale-switch-carry";
import { buildCoupleChartViewUrl, type CoupleChartView } from "@/lib/couple-chart-view";
import {
  filterByPayer,
  parsePayer,
  type CoupleControlExpense,
  type CoupleControlPerson,
} from "@/lib/couple-control";
import {
  PRESENT_PARTS,
  buildPartSeries,
  parsePresentPart,
  type PartCents,
  type PartPercentages,
  type PresentPart,
} from "@/lib/present-parts";
import { ALL_CATEGORIES, filterActualExpenses, type CategorySelection } from "@/lib/spending";

type CoupleControlDashboardProps = {
  today: string;
  categories: CategoryOption[];
  people: CoupleControlPerson[];
  expenses: CoupleControlExpense[];
  partPercentages: PartPercentages;
  presentLimitCents: number;
  partLimitCents: PartCents;
  /** Visão do gráfico vinda do endereço (?chart=), lida no servidor (feature 017) */
  initialView: CoupleChartView;
};

/**
 * Dashboard do mês do casal: quem pagou, categoria, barra de uso por parte, resumo, gráfico e lista
 * dos gastos. Ordem dos filtros: quem pagou → categoria → parte. Os limites (do planejamento do
 * casal) nunca mudam com os filtros.
 */
export function CoupleControlDashboard({
  today,
  categories,
  people,
  expenses,
  partPercentages,
  presentLimitCents,
  partLimitCents,
  initialView,
}: CoupleControlDashboardProps) {
  const { t, formatMonth } = useI18n();
  const localizedPath = useLocalizedPath();
  const selectId = useId();
  const headingId = useId();
  const listHeadingId = useId();
  const [selected, setSelected] = useState<CategorySelection>(ALL_CATEGORIES);
  const [activePart, setActivePart] = useState<PresentPart | null>(null);
  const [payer, setPayer] = useState<string | null>(null);
  const [view, setView] = useState<CoupleChartView>(initialView);
  // Na troca de idioma, os filtros continuam, sem ir para o endereço (feature 008)
  useLocaleSwitchCarry("control.part", activePart, (carried) => {
    setActivePart(parsePresentPart(carried));
  });
  useLocaleSwitchCarry("coupleControl.payer", payer, (carried) => {
    setPayer(parsePayer(carried, people));
  });

  // Se a categoria selecionada deixar de existir, volta para "Todos"
  const selection =
    selected === ALL_CATEGORIES || categories.some((category) => category.id === selected)
      ? selected
      : ALL_CATEGORIES;

  const byPayer = useMemo(() => filterByPayer(expenses, payer), [expenses, payer]);
  const byCategory = useMemo(
    () => filterActualExpenses(byPayer, { category: selection, part: null }),
    [byPayer, selection],
  );
  const items = useMemo(
    () => filterActualExpenses(byCategory, { category: ALL_CATEGORIES, part: activePart }),
    [byCategory, activePart],
  );

  function changeView(next: CoupleChartView) {
    setView(next);
    // replaceState: guarda a visão no endereço sem recarregar e sem nova entrada no histórico
    window.history.replaceState(null, "", localizedPath(buildCoupleChartViewUrl(next)));
  }

  function toggle(part: PresentPart) {
    setActivePart((current) => (current === part ? null : part));
  }

  return (
    <div className="flex flex-col gap-9">
      <section aria-labelledby={headingId} className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id={headingId} className="text-sm font-medium text-muted-foreground">
            {formatMonth(today)}
          </h2>
          <PayerFilter people={people} value={payer} onChange={setPayer} />
          <div className="flex w-full flex-col gap-1.5 sm:w-56">
            <Label htmlFor={selectId}>{t("control.categoryLabel")}</Label>
            <CategorySelect
              id={selectId}
              value={selection}
              onChange={setSelected}
              categories={categories}
              emptyOption={{ value: ALL_CATEGORIES, label: t("control.allCategories") }}
            />
          </div>
        </div>
        <MonthOverview
          actualExpenses={byCategory}
          endDate={today}
          monthLabel={formatMonth(today)}
          partPercentages={partPercentages}
          percentBase="limit"
          presentLimitCents={presentLimitCents}
          partLimitCents={partLimitCents}
          activePart={activePart}
          onTogglePart={toggle}
          chart={
            <div className="flex flex-col gap-4">
              <CoupleChartViewToggle value={view} onChange={changeView} />
              {view === "people" ? (
                <CouplePeopleChart
                  people={people}
                  togetherLimitCents={presentLimitCents}
                  expenses={items.map((item) => ({
                    userId: item.paidByUserId,
                    amountCents: item.amountCents,
                    spentOn: item.spentOn,
                  }))}
                  endDate={today}
                  monthLabel={formatMonth(today)}
                  activeUserId={payer}
                />
              ) : (
                <SpendingChart
                  series={buildPartSeries(byCategory, today)}
                  parts={activePart ? [activePart] : PRESENT_PARTS}
                  limits={partLimitCents}
                  monthLabel={formatMonth(today)}
                  showTotal
                />
              )}
            </div>
          }
        />
      </section>
      <section aria-labelledby={listHeadingId} className="flex flex-col gap-2 border-t pt-7">
        <h2 id={listHeadingId} className="text-lg font-semibold">
          {t("control.monthExpensesTitle")}
        </h2>
        <ActualExpenseList
          actualExpenses={items}
          categories={categories}
          showCategory={selection === ALL_CATEGORIES}
          couple={{ people }}
        />
      </section>
    </div>
  );
}
