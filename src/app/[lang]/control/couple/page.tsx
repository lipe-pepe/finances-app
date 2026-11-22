import { redirect } from "next/navigation";
import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import { getCoupleControlData } from "@/features/couple-control/queries";
import { UnplannedMonthCard } from "@/features/home/components/home-month-states";
import { AppHeader } from "@/features/planning/components/app-header";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_PATH, HOME_INDIVIDUAL_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { toPlanningMonth } from "@/lib/planning-month";

// Controle do casal (feature 016, FR-005 e FR-006): gastos do casal no mês, com quem pagou cada um.
// Sem casal volta à Home (aba Individual); com o planejamento do casal ainda não confirmado, mostra
// o convite a planejar em vez de redirecionar.
export default async function CoupleControlPage() {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const [data, { t, localizePath }] = await Promise.all([getCoupleControlData(userId, today), getI18n()]);
  if (!data) redirect(`${localizePath(HOME_PATH)}${HOME_INDIVIDUAL_SEARCH}`);

  const title = (
    <h2 className="text-3xl font-bold tracking-tight tablet:text-4xl">{t("coupleControl.title")}</h2>
  );

  if (data.status === "unplanned") {
    return (
      <>
        <AppHeader />
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
          {title}
          <UnplannedMonthCard month={toPlanningMonth(today)} href={COUPLE_PLANNING_PATH} />
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-28 tablet:px-6 tablet:py-10">
        {title}
        <CoupleControlDashboard
          today={data.today}
          categories={data.categories}
          people={data.people}
          expenses={data.expenses}
          partPercentages={data.partPercentages}
          presentLimitCents={data.presentLimitCents}
          partLimitCents={data.partLimitCents}
        />
      </main>
    </>
  );
}
