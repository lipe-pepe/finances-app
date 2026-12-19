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
import type { CoupleMonthControl } from "@/features/couple-control/queries";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { UnplannedMonthCard } from "@/features/home/components/home-month-states";
import { CoupleMonthClosingView } from "@/features/month-closing/components/couple-month-closing-view";
import { NoPlanClosing } from "@/features/month-closing/components/no-plan-closing";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { getOverLimitAlerts } from "@/lib/couple-limits";
import { formatPlanningMonth } from "@/lib/planning-month";

type CoupleHomeViewProps = {
  data: CoupleHomeMonthData;
  /** Dia de hoje no fuso da aplicação */
  today: string;
  categories: CategoryOption[];
  /** Mês atual, "YYYY-MM-01", para o aviso de mês fechado */
  currentMonth?: string;
  /** Fechamento do casal no mês fechado com planejamento confirmado (feature 025) */
  closing?: CoupleMonthControl | null;
  /** O acerto do mês está marcado como acertado (feature 025) */
  settled?: boolean;
  /** O mês atual já está planejado pelo casal (Fechamento, FR-030) */
  currentPlanned?: boolean;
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
  closing = null,
  settled = false,
  currentPlanned = false,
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
  // Mês encerrado (feature 025): o Fechamento do casal, ou só o aviso sem planejamento
  if (data.status === "closedUnplanned" || (data.status === "closed" && !closing)) {
    return (
      <NoPlanClosing
        month={data.month}
        newMonth={currentMonth}
        audience="couple"
        href={COUPLE_PLANNING_PATH}
        currentPlanned={currentPlanned}
      />
    );
  }
  if (data.status === "closed" && closing) {
    return (
      <CoupleMonthClosingView
        control={closing}
        settled={settled}
        newMonth={currentMonth}
        currentPlanned={currentPlanned}
      />
    );
  }

  const monthLabel = formatPlanningMonth(data.month, locale);
  const endDate = today;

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
          className="hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
        >
          <h2 id="couple-form-title" className="font-semibold">
            {t("couple.home.registerTitle")}
          </h2>
          <ActualExpenseForm mode="create" categories={categories} target="couple" />
        </aside>
      </div>
      <RegisterExpenseButton target="couple" />
    </ActualExpenseSheetProvider>
  );
}
