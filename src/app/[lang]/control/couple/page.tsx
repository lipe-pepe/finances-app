import { BackLink } from "@/components/back-link";
import { redirect } from "next/navigation";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import {
  ActualExpenseSheetProvider,
  RegisterExpenseButton,
} from "@/features/control/components/actual-expense-sheet";
import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import { getCoupleControlData } from "@/features/couple-control/queries";
import { UnplannedMonthCard } from "@/features/home/components/home-month-states";
import { AppHeader } from "@/features/planning/components/app-header";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_PATH, HOME_COUPLE_SEARCH, HOME_INDIVIDUAL_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { COUPLE_CHART_VIEW_PARAM, parseCoupleChartView } from "@/lib/couple-chart-view";
import { toPlanningMonth } from "@/lib/planning-month";

// Controle do casal (feature 016, FR-005 e FR-006): gastos do casal no mês, com quem pagou cada um.
// Sem casal volta à Home (aba Individual); com o planejamento do casal ainda não confirmado, mostra
// o convite a planejar em vez de redirecionar.
type CoupleControlPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CoupleControlPage({ searchParams }: CoupleControlPageProps) {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const [data, params, { t, localizePath }] = await Promise.all([
    getCoupleControlData(userId, today),
    searchParams,
    getI18n(),
  ]);
  if (!data) redirect(`${localizePath(HOME_PATH)}${HOME_INDIVIDUAL_SEARCH}`);

  const backLink = <BackLink href={`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`} />;
  const title = (
    <h2 className="text-3xl font-bold tracking-tight tablet:text-4xl">{t("coupleControl.title")}</h2>
  );

  if (data.status === "unplanned") {
    return (
      <>
        <AppHeader />
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
          {backLink}
          {title}
          <UnplannedMonthCard month={toPlanningMonth(today)} href={COUPLE_PLANNING_PATH} />
        </main>
      </>
    );
  }

  // Desktop: painel à esquerda e card de registro à direita; abaixo de 720 px, botão fixo no rodapé
  // que abre o formulário num painel (mesmo desenho do Controle individual)
  return (
    <>
      <AppHeader />
      <ActualExpenseSheetProvider categories={data.categories} target="couple">
        <main className="mx-auto flex w-full max-w-6xl flex-wrap items-start gap-10 px-4 pt-8 pb-28 tablet:px-6 tablet:py-10">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
            {backLink}
            {title}
            <CoupleControlDashboard
              today={data.today}
              categories={data.categories}
              people={data.people}
              expenses={data.expenses}
              partPercentages={data.partPercentages}
              presentLimitCents={data.presentLimitCents}
              partLimitCents={data.partLimitCents}
              initialView={parseCoupleChartView(params[COUPLE_CHART_VIEW_PARAM])}
            />
          </div>
          <aside
            aria-labelledby="register-couple-expense-title"
            className="hidden min-w-0 flex-[1_1_300px] flex-col gap-4 rounded-xl border bg-card p-5 tablet:flex"
          >
            <h2 id="register-couple-expense-title" className="font-semibold">
              {t("couple.home.registerTitle")}
            </h2>
            <ActualExpenseForm mode="create" target="couple" categories={data.categories} />
          </aside>
        </main>
        <RegisterExpenseButton target="couple" />
      </ActualExpenseSheetProvider>
    </>
  );
}
