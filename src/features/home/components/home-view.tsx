"use client";
// Client Component: guarda a parte ativa do painel e o painel de registro do celular; o mês e a aba
// vêm do HomeShell (feature 014), que guarda o estado de topo.

import { useState } from "react";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import {
  ActualExpenseSheetProvider,
  RegisterExpenseButton,
} from "@/features/control/components/actual-expense-sheet";
import { MonthOverview } from "@/features/control/components/month-overview";
import { UnplannedMonthCard } from "@/features/home/components/home-month-states";
import type { HomeMonthData } from "@/features/home/queries";
import { MonthClosingView } from "@/features/month-closing/components/month-closing-view";
import { NoPlanClosing } from "@/features/month-closing/components/no-plan-closing";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { PLANNING_PATH, withView } from "@/lib/app-routes";
import { formatPlanningMonth } from "@/lib/planning-month";
import type { PresentPart } from "@/lib/present-parts";

type HomeViewProps = {
  today: string;
  currentMonth: string;
  /** Dados do mês escolhido no topo da Home */
  data: HomeMonthData;
  categories: CategoryOption[];
  /** Destino do Planejar do mês sem planejamento, calculado no servidor (feature 015, FR-003) */
  planHref?: string;
  /** O mês atual já está planejado na aba Individual (Fechamento, FR-030) */
  currentPlanned?: boolean;
};

/**
 * Aba Individual da Home (feature 009): conforme o estado do mês, o painel do Controle com o
 * formulário, o aviso de mês fechado ou os convites de planejamento. O select de mês e o selo
 * FECHADO ficam na linha das abas (HomeShell, feature 014).
 */
export function HomeView({ today, currentMonth, data, categories, planHref, currentPlanned = false }: HomeViewProps) {
  // A parte ativa vale só para o mês em que foi escolhida (FR-011): o pai remonta o componente
  // com `key` ao trocar de mês
  const [activePart, setActivePart] = useState<PresentPart | null>(null);

  function togglePart(part: PresentPart) {
    setActivePart((active) => (active === part ? null : part));
  }

  return (
    <ActualExpenseSheetProvider categories={categories}>
      <HomeMonthContent
        data={data}
        today={today}
        currentMonth={currentMonth}
        categories={categories}
        activePart={activePart}
        onTogglePart={togglePart}
        planHref={planHref}
        currentPlanned={currentPlanned}
      />
      {data.status === "open" && <RegisterExpenseButton />}
    </ActualExpenseSheetProvider>
  );
}

type HomeMonthContentProps = {
  data: HomeMonthData;
  today: string;
  currentMonth: string;
  categories: CategoryOption[];
  activePart: PresentPart | null;
  onTogglePart: (part: PresentPart) => void;
  planHref?: string;
  currentPlanned: boolean;
};

/** Conteúdo do mês conforme o estado (data-model.md, HomeMonthStatus). */
function HomeMonthContent({
  data,
  today,
  currentMonth,
  categories,
  activePart,
  onTogglePart,
  planHref,
  currentPlanned,
}: HomeMonthContentProps) {
  const { t, locale } = useI18n();

  if (data.status === "unplanned") return <UnplannedMonthCard month={data.month} href={planHref} />;
  // Mês encerrado (feature 025): o Fechamento, ou só o aviso sem planejamento
  if (data.status === "closedUnplanned") {
    return (
      <NoPlanClosing
        month={data.month}
        newMonth={currentMonth}
        audience="individual"
        href={planHref ?? withView(PLANNING_PATH, "individual")}
        currentPlanned={currentPlanned}
      />
    );
  }
  if (data.status === "closed") {
    return (
      <MonthClosingView
        data={data}
        categories={categories}
        newMonth={currentMonth}
        currentPlanned={currentPlanned}
        planHref={planHref ?? withView(PLANNING_PATH, "individual")}
      />
    );
  }

  const endDate = today;

  return (
    <div className="flex flex-wrap items-start gap-10">
      <section
        aria-label={formatPlanningMonth(data.month, locale)}
        className="flex min-w-0 flex-[999_1_560px] flex-col gap-5"
      >
        <MonthOverview
          actualExpenses={data.actualExpenses}
          endDate={endDate}
          monthLabel={formatPlanningMonth(data.month, locale)}
          partPercentages={data.limits.partPercentages}
          presentLimitCents={data.limits.presentLimitCents}
          partLimitCents={data.limits.partLimitCents}
          activePart={activePart}
          onTogglePart={onTogglePart}
        />
      </section>
      <aside
        aria-labelledby="home-form-title"
        className="hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
      >
        <h2 id="home-form-title" className="font-semibold">
          {t("control.registerSheetTitle")}
        </h2>
        <ActualExpenseForm mode="create" categories={categories} />
      </aside>
    </div>
  );
}
