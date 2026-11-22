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
import { PersonalPlanningNotice } from "@/features/couple-home/components/personal-planning-notice";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import {
  ClosedMonthNotice,
  NotPlannedMonthCard,
  UnplannedMonthCard,
} from "@/features/home/components/home-month-states";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { getMonthRange } from "@/lib/calendar";
import { getOverLimitAlerts } from "@/lib/couple-limits";
import { formatPlanningMonth } from "@/lib/planning-month";

type CoupleHomeViewProps = {
  data: CoupleHomeMonthData;
  /** Dia de hoje no fuso da aplicação */
  today: string;
  categories: CategoryOption[];
  /** Mês atual, "YYYY-MM-01", para o aviso de mês fechado */
  currentMonth?: string;
  /** Volta ao mês atual (botão do aviso de mês fechado) */
  onGoToCurrent?: () => void;
};

/**
 * Conteúdo da aba Casal no mês (feature 014), conforme o estado dele: o painel das duas pessoas e
 * de Juntos com os avisos e o formulário, o aviso de mês fechado ou os convites de planejamento.
 * Com o planejamento individual pendente, o aviso vem acima dos avisos de limite (feature 015).
 * O filtro de pessoa vale só para o mês e a aba abertos.
 */
export function CoupleHomeView({
  data,
  today,
  categories,
  currentMonth = data.month,
  onGoToCurrent = () => undefined,
}: CoupleHomeViewProps) {
  const { t, locale } = useI18n();
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  // Os avisos olham o mês todo de cada pessoa, não o filtro
  const alerts = useMemo(() => {
    const spentByUser: Record<string, number> = {};
    for (const expense of data.expenses) {
      spentByUser[expense.userId] = (spentByUser[expense.userId] ?? 0) + expense.amountCents;
    }
    return getOverLimitAlerts(data.people, spentByUser);
  }, [data.people, data.expenses]);

  if (data.status === "unplanned") {
    return <UnplannedMonthCard month={data.month} href={COUPLE_PLANNING_PATH} />;
  }
  if (data.status === "closedUnplanned") return <NotPlannedMonthCard />;

  const isOpen = data.status === "open";
  const monthLabel = formatPlanningMonth(data.month, locale);
  // No mês atual o gráfico vai até hoje; num mês fechado, até o último dia do mês
  const endDate = isOpen ? today : getMonthRange(data.month).last;

  return (
    <ActualExpenseSheetProvider categories={categories} target="couple">
      <div className="flex flex-wrap items-start gap-10">
        <section
          aria-label={t("couple.home.sectionLabel")}
          className="flex min-w-0 flex-[999_1_560px] flex-col gap-5"
        >
          {data.personalPlanningPending && <PersonalPlanningNotice month={data.month} />}
          <OverLimitAlerts alerts={alerts} />
          <CoupleMonthOverview
            data={data}
            endDate={endDate}
            monthLabel={monthLabel}
            activeUserId={activeUserId}
            onSelect={setActiveUserId}
          />
        </section>
        <aside
          aria-labelledby="couple-form-title"
          className={
            isOpen
              ? "hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
              : "flex min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5"
          }
        >
          <h2 id="couple-form-title" className="font-semibold">
            {t("couple.home.registerTitle")}
          </h2>
          {isOpen ? (
            <ActualExpenseForm mode="create" categories={categories} target="couple" />
          ) : (
            <ClosedMonthNotice currentMonth={currentMonth} onGoToCurrent={onGoToCurrent} />
          )}
        </aside>
      </div>
      {isOpen && <RegisterExpenseButton target="couple" />}
    </ActualExpenseSheetProvider>
  );
}
