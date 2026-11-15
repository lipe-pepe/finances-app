"use client";
// Client Component: guarda a pessoa que filtra o painel e reúne os blocos da aba Casal no mês.

import { useMemo, useState } from "react";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import {
  ActualExpenseSheetProvider,
  RegisterExpenseButton,
} from "@/features/control/components/actual-expense-sheet";
import { CoupleMonthOverview } from "@/features/couple-home/components/couple-month-overview";
import { OverLimitAlerts } from "@/features/couple-home/components/over-limit-alerts";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { getMonthRange } from "@/lib/calendar";
import { getOverLimitAlerts } from "@/lib/couple-limits";
import { formatPlanningMonth } from "@/lib/planning-month";

type CoupleHomeViewProps = {
  data: CoupleHomeMonthData;
  /** Dia de hoje no fuso da aplicação */
  today: string;
  categories: CategoryOption[];
};

/**
 * Conteúdo da aba Casal no mês (feature 014): a seção "Gastos do casal no mês" com o painel das
 * duas pessoas e de Juntos. O filtro de pessoa vale só para o mês e a aba abertos.
 */
export function CoupleHomeView({ data, today, categories }: CoupleHomeViewProps) {
  const { t, locale } = useI18n();
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const monthLabel = formatPlanningMonth(data.month, locale);
  // Os avisos olham o mês todo de cada pessoa, não o filtro
  const alerts = useMemo(() => {
    const spentByUser: Record<string, number> = {};
    for (const expense of data.expenses) {
      spentByUser[expense.userId] = (spentByUser[expense.userId] ?? 0) + expense.amountCents;
    }
    return getOverLimitAlerts(data.people, spentByUser);
  }, [data.people, data.expenses]);
  // No mês atual o gráfico vai até hoje; num mês fechado, até o último dia do mês
  const endDate = data.status === "open" ? today : getMonthRange(data.month).last;

  const isOpen = data.status === "open";

  return (
    <ActualExpenseSheetProvider categories={categories} target="couple">
      <div className="flex flex-wrap items-start gap-10">
        <section aria-label={t("couple.home.sectionLabel")} className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <OverLimitAlerts alerts={alerts} />
          <CoupleMonthOverview
            data={data}
            endDate={endDate}
            monthLabel={monthLabel}
            activeUserId={activeUserId}
            onSelect={setActiveUserId}
          />
        </section>
        {isOpen && (
          <aside
            aria-labelledby="couple-form-title"
            className="hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
          >
            <h2 id="couple-form-title" className="font-semibold">
              {t("couple.home.registerTitle")}
            </h2>
            <ActualExpenseForm mode="create" categories={categories} target="couple" />
          </aside>
        )}
      </div>
      {isOpen && <RegisterExpenseButton target="couple" />}
    </ActualExpenseSheetProvider>
  );
}
