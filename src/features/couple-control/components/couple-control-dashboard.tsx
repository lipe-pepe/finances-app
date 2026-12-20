"use client";
// Client Component: guarda a visão, a pessoa ou a parte ativa e a categoria, e filtra os gastos do
// mês no navegador, sem ida ao servidor a cada troca (features 016 e 018; mesmo padrão do Controle).

import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import { MonthOverview } from "@/features/control/components/month-overview";
import { CoupleChartViewToggle } from "@/features/couple-control/components/couple-chart-view-toggle";
import { CoupleMonthOverview } from "@/features/couple-home/components/couple-month-overview";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { useLocaleSwitchCarry } from "@/i18n/locale-switch-carry";
import {
  COUPLE_CHART_VIEW_PARAM,
  parseCoupleChartView,
  type CoupleChartView,
} from "@/lib/couple-chart-view";
import {
  filterByPayer,
  parsePayer,
  type CoupleControlExpense,
  type CoupleControlPerson,
} from "@/lib/couple-control";
import {
  parsePresentPart,
  type PartCents,
  type PartPercentages,
  type PresentPart,
} from "@/lib/present-parts";
import { replaceSearchParam } from "@/lib/replace-search-param";
import { ALL_CATEGORIES, filterActualExpenses, type CategorySelection } from "@/lib/spending";

type CoupleControlDashboardProps = {
  today: string;
  categories: CategoryOption[];
  /** As duas pessoas do casal, o usuário logado primeiro */
  people: [CoupleControlPerson, CoupleControlPerson];
  expenses: CoupleControlExpense[];
  partPercentages: PartPercentages;
  presentLimitCents: number;
  partLimitCents: PartCents;
  /** Último dia do gráfico e do título; padrão `today`. O Fechamento passa o último dia do mês (feature 025) */
  endDate?: string;
  /** Lista sem editar nem apagar e com o total exibido (Fechamento, feature 025) */
  readOnly?: boolean;
};

/**
 * Dashboard do mês do casal: a visão ("Quem gastou" ou "Tipo de gasto") troca barra, resumo,
 * gráfico e lista; a categoria vale nas duas. Em "Quem gastou" a barra filtra por pessoa; em "Tipo
 * de gasto", por parte. Os limites (do planejamento do casal) nunca mudam com os filtros.
 */
export function CoupleControlDashboard({
  today,
  categories,
  people,
  expenses,
  partPercentages,
  presentLimitCents,
  partLimitCents,
  endDate = today,
  readOnly = false,
}: CoupleControlDashboardProps) {
  const { t, formatMonth } = useI18n();
  const selectId = useId();
  const headingId = useId();
  const listHeadingId = useId();
  const [selected, setSelected] = useState<CategorySelection>(ALL_CATEGORIES);
  const [activePart, setActivePart] = useState<PresentPart | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  // A visão do gráfico vem do endereço (?chart=), sem apagar a aba (feature 024)
  const view = parseCoupleChartView(useSearchParams().get(COUPLE_CHART_VIEW_PARAM));
  // Na troca de idioma, os filtros continuam, sem ir para o endereço (feature 008)
  useLocaleSwitchCarry("control.part", activePart, (carried) => {
    setActivePart(parsePresentPart(carried));
  });
  useLocaleSwitchCarry("coupleControl.person", person, (carried) => {
    setPerson(parsePayer(carried, people));
  });

  // Se a categoria selecionada deixar de existir, volta para "Todos"
  const selection =
    selected === ALL_CATEGORIES || categories.some((category) => category.id === selected)
      ? selected
      : ALL_CATEGORIES;

  // Uma pessoa só vale em "Quem gastou" e uma parte só em "Tipo de gasto"
  const activePerson = view === "people" ? person : null;
  const part = view === "type" ? activePart : null;

  const byCategory = useMemo(
    () => filterActualExpenses(expenses, { category: selection, part: null }),
    [expenses, selection],
  );
  const items = useMemo(
    () =>
      view === "people"
        ? filterByPayer(byCategory, activePerson)
        : filterActualExpenses(byCategory, { category: ALL_CATEGORIES, part }),
    [byCategory, view, activePerson, part],
  );
  const peopleExpenses = useMemo(
    () =>
      byCategory.map((item) => ({
        userId: item.paidByUserId,
        amountCents: item.amountCents,
        spentOn: item.spentOn,
        part: item.part,
      })),
    [byCategory],
  );

  function changeView(next: CoupleChartView) {
    // Trocar de visão desfaz a pessoa e a parte; a categoria continua
    setPerson(null);
    setActivePart(null);
    replaceSearchParam(COUPLE_CHART_VIEW_PARAM, next);
  }

  function toggle(part: PresentPart) {
    setActivePart((current) => (current === part ? null : part));
  }

  return (
    <div className="flex flex-col gap-9">
      <section aria-labelledby={headingId} className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id={headingId} className="text-sm font-medium text-muted-foreground">
            {formatMonth(endDate)}
          </h2>
          <CoupleChartViewToggle value={view} onChange={changeView} />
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
        {view === "people" ? (
          <CoupleMonthOverview
            data={{ people, togetherLimitCents: presentLimitCents, expenses: peopleExpenses }}
            endDate={endDate}
            monthLabel={formatMonth(endDate)}
            activeUserId={activePerson}
            onSelect={setPerson}
          />
        ) : (
          <MonthOverview
            actualExpenses={byCategory}
            endDate={endDate}
            monthLabel={formatMonth(endDate)}
            partPercentages={partPercentages}
            percentBase="limit"
            presentLimitCents={presentLimitCents}
            partLimitCents={partLimitCents}
            activePart={part}
            onTogglePart={toggle}
            showTotal
          />
        )}
      </section>
      <section aria-labelledby={listHeadingId} className="flex flex-col gap-2 border-t pt-7">
        <h2 id={listHeadingId} className="text-lg font-semibold">
          {t("control.monthExpensesTitle")}
        </h2>
        <ActualExpenseList
          actualExpenses={items}
          categories={categories}
          couple={{ people }}
          readOnly={readOnly}
        />
      </section>
    </div>
  );
}
