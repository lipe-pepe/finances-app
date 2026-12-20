"use client";
// Client Component: guarda a categoria selecionada e a parte ativa e filtra os dados do mês no
// navegador, sem ida ao servidor a cada troca (FR-020, SC-004; feature 006, FR-026–FR-028).

import { useId, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import { MonthOverview } from "@/features/control/components/month-overview";
import type { ActualExpenseItem } from "@/features/control/queries";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { useLocaleSwitchCarry } from "@/i18n/locale-switch-carry";
import {
  parsePresentPart,
  type PartCents,
  type PartPercentages,
  type PresentPart,
} from "@/lib/present-parts";
import { ALL_CATEGORIES, filterActualExpenses, type CategorySelection } from "@/lib/spending";

type ControlDashboardProps = {
  today: string;
  categories: CategoryOption[];
  actualExpenses: ActualExpenseItem[];
  partPercentages: PartPercentages;
  presentLimitCents: number;
  partLimitCents: PartCents;
  /** Último dia do gráfico e do título; padrão `today`. O Fechamento passa o último dia do mês (feature 025) */
  endDate?: string;
  /** Lista sem editar nem apagar e com o total exibido (Fechamento, feature 025) */
  readOnly?: boolean;
};

/**
 * Dashboard do mês: seleção de categoria, barra de uso por parte (que ativa uma parte), resumo,
 * gráfico e lista dos gastos realizados. Sem parte ativa, tudo mostra o Momento Presente inteiro.
 */
export function ControlDashboard({
  today,
  categories,
  actualExpenses,
  partPercentages,
  presentLimitCents,
  partLimitCents,
  endDate = today,
  readOnly = false,
}: ControlDashboardProps) {
  const { t, formatMonth } = useI18n();
  const selectId = useId();
  const headingId = useId();
  const listHeadingId = useId();
  const [selected, setSelected] = useState<CategorySelection>(ALL_CATEGORIES);
  // Parte ativa: começa sem nenhuma e não fica no endereço (FR-031)
  const [activePart, setActivePart] = useState<PresentPart | null>(null);
  // Na troca de idioma, a parte ativa continua ativa, sem ir para o endereço (feature 008)
  useLocaleSwitchCarry("control.part", activePart, (carried) => {
    setActivePart(parsePresentPart(carried));
  });

  // Se a categoria selecionada deixar de existir, volta para "Todos"
  const selection =
    selected === ALL_CATEGORIES || categories.some((category) => category.id === selected)
      ? selected
      : ALL_CATEGORIES;

  // A categoria filtra só os gastos, nunca os limites (Clarifications da feature 006)
  const byCategory = useMemo(
    () => filterActualExpenses(actualExpenses, { category: selection, part: null }),
    [actualExpenses, selection],
  );
  const items = useMemo(
    () => filterActualExpenses(byCategory, { category: ALL_CATEGORIES, part: activePart }),
    [byCategory, activePart],
  );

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
          endDate={endDate}
          monthLabel={formatMonth(endDate)}
          partPercentages={partPercentages}
          presentLimitCents={presentLimitCents}
          partLimitCents={partLimitCents}
          activePart={activePart}
          onTogglePart={toggle}
          showTotal
        />
      </section>
      <section aria-labelledby={listHeadingId} className="flex flex-col gap-2 border-t pt-7">
        <h2 id={listHeadingId} className="text-lg font-semibold">
          {t("control.monthExpensesTitle")}
        </h2>
        <ActualExpenseList
          actualExpenses={items}
          categories={categories}
          readOnly={readOnly}
        />
      </section>
    </div>
  );
}
