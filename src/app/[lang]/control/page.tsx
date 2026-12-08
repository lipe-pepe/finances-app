import type { ReactNode } from "react";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import {
  ActualExpenseSheetProvider,
  RegisterExpenseButton,
} from "@/features/control/components/actual-expense-sheet";
import { ControlDashboard } from "@/features/control/components/control-dashboard";
import { getControlData } from "@/features/control/queries";
import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import { getCoupleControlData } from "@/features/couple-control/queries";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import { getCouple } from "@/features/couple/queries";
import { UnplannedMonthCard } from "@/features/home/components/home-month-states";
import { AppHeader } from "@/features/planning/components/app-header";
import type { CategoryOption } from "@/features/planning/queries";
import { ViewBackLink } from "@/features/view/components/view-back-link";
import { ViewPanels } from "@/features/view/components/view-panels";
import { ViewScope } from "@/features/view/components/view-scope";
import { ViewTitle } from "@/features/view/components/view-title";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { toPlanningMonth } from "@/lib/planning-month";

type ControlPanelProps = {
  target: "couple" | "individual";
  categories: CategoryOption[];
  registerTitle: string;
  children: ReactNode;
};

// Desktop: dashboard à esquerda e formulário de registro num card à direita (FR-012). Abaixo de
// 720 px: botão fixo no rodapé que abre o formulário num painel (FR-013). Cada aba tem o próprio
// painel de registro, para o gasto ir para o lugar certo (feature 024, research R4).
function ControlPanel({ target, categories, registerTitle, children }: ControlPanelProps) {
  const titleId = `register-${target}-expense-title`;
  return (
    <ActualExpenseSheetProvider categories={categories} target={target}>
      <div className="flex flex-wrap items-start gap-10">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">{children}</div>
        <aside
          aria-labelledby={titleId}
          className="hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
        >
          <h2 id={titleId} className="font-semibold">
            {registerTitle}
          </h2>
          <ActualExpenseForm mode="create" target={target} categories={categories} />
        </aside>
      </div>
      <RegisterExpenseButton target={target} />
    </ActualExpenseSheetProvider>
  );
}

// Página Controle, com as abas Casal e Individual (feature 024): gastos realizados do mês atual,
// renderizados no servidor. Na aba Casal, sem casal há o convite; com o planejamento do casal não
// confirmado, o convite a planejar.
export default async function ControlPage() {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const [data, couple, coupleData, { t }] = await Promise.all([
    getControlData(userId, today),
    getCouple(userId),
    getCoupleControlData(userId, today),
    getI18n(),
  ]);
  const hasCouple = couple !== null;

  const couplePanel =
    !hasCouple || !coupleData ? (
      <NoPartnerCard />
    ) : coupleData.status === "unplanned" ? (
      <UnplannedMonthCard month={toPlanningMonth(today)} href={COUPLE_PLANNING_PATH} />
    ) : (
      <ControlPanel
        target="couple"
        categories={coupleData.categories}
        registerTitle={t("couple.home.registerTitle")}
      >
        <CoupleControlDashboard
          today={coupleData.today}
          categories={coupleData.categories}
          people={coupleData.people}
          expenses={coupleData.expenses}
          partPercentages={coupleData.partPercentages}
          presentLimitCents={coupleData.presentLimitCents}
          partLimitCents={coupleData.partLimitCents}
        />
      </ControlPanel>
    );

  const individualPanel = (
    <ControlPanel
      target="individual"
      categories={data.categories}
      registerTitle={t("control.registerSheetTitle")}
    >
      <ControlDashboard
        today={data.today}
        categories={data.categories}
        actualExpenses={data.actualExpenses}
        partPercentages={data.partPercentages}
        presentLimitCents={data.presentLimitCents}
        partLimitCents={data.partLimitCents}
      />
    </ControlPanel>
  );

  return (
    <ViewScope hasCouple={hasCouple}>
      <AppHeader current="control" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-28 tablet:px-6 tablet:py-10">
        <ViewBackLink />
        <ViewPanels
          ariaLabel={t("viewPages.controlTabsLabel")}
          leading={<ViewTitle couple={t("coupleControl.title")} individual={t("viewPages.controlTitle")} />}
          couple={couplePanel}
          individual={individualPanel}
        />
      </main>
    </ViewScope>
  );
}
