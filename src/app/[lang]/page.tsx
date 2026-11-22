import { getCoupleHomeMonthData } from "@/features/couple-home/queries";
import { getCouple } from "@/features/couple/queries";
import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { HomeShell } from "@/features/home/components/home-shell";
import { getHomeMonthData, getHomeMonths } from "@/features/home/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { getCategoryOptions } from "@/features/planning/queries";
import { requireUserId } from "@/lib/auth";
import { COUPLE_CONTROL_PATH, COUPLE_PLAN_PAGE_PATH } from "@/lib/app-routes";
import { getCouplePlanningStatus } from "@/features/couple-planning/queries";
import { getToday } from "@/lib/calendar";
import { parseHomeView, resolveIndividualPlanHref, VIEW_PARAM } from "@/lib/home-view";
import { toPlanningMonth } from "@/lib/planning-month";

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Home (features 009, 011 e 014): o endereço inicial da plataforma. Renderiza no servidor o mês atual e a
// lista de meses; trocar de mês acontece no HomeShell, sem mudar o endereço (FR-006). A aba inicial
// é a do casal para quem tem casal e a Individual para quem não tem; `?view=` escolhe a aba.
export default async function HomePage({ searchParams }: HomePageProps) {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const currentMonth = toPlanningMonth(today);
  const [current, months, categories, couple, coupleHome, coupleStatus, params] = await Promise.all([
    getHomeMonthData(userId, currentMonth, today),
    getHomeMonths(userId, today),
    getCategoryOptions(),
    getCouple(userId),
    getCoupleHomeMonthData(userId, currentMonth, today),
    getCouplePlanningStatus(userId, currentMonth),
    searchParams,
  ]);

  const hasCouple = couple !== null;
  // O Planejar da aba Individual vai ao fluxo certo para cada caso (feature 015, FR-003)
  const individualPlanHref = resolveIndividualPlanHref({
    hasCouple,
    coupleConfirmed: coupleStatus?.confirmed ?? false,
  });

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <HomeShell
          initialView={parseHomeView(params[VIEW_PARAM], hasCouple)}
          today={today}
          currentMonth={currentMonth}
          months={months}
          current={{ individual: current, couple: coupleHome }}
          couple={couple}
          categories={categories}
          individualPlanHref={individualPlanHref}
          individualShortcuts={<HomeShortcuts />}
          coupleShortcuts={<HomeShortcuts planningHref={COUPLE_PLAN_PAGE_PATH} controlHref={COUPLE_CONTROL_PATH} />}
        />
      </main>
    </>
  );
}
