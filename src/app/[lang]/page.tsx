import { getCoupleHomeMonthData } from "@/features/couple-home/queries";
import { getCouple } from "@/features/couple/queries";
import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { HomeShell } from "@/features/home/components/home-shell";
import { getHomeMonthData, getHomeMonths } from "@/features/home/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { getCategoryOptions } from "@/features/planning/queries";
import { requireUserId } from "@/lib/auth";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { getToday } from "@/lib/calendar";
import { parseHomeView, VIEW_PARAM } from "@/lib/home-view";
import { toPlanningMonth } from "@/lib/planning-month";

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Home (features 009, 011 e 014): o endereço inicial da plataforma. Renderiza no servidor o mês atual e a
// lista de meses; trocar de mês acontece no HomeShell, sem mudar o endereço (FR-006). `?view=couple`
// abre a aba Casal.
export default async function HomePage({ searchParams }: HomePageProps) {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const currentMonth = toPlanningMonth(today);
  const [current, months, categories, couple, coupleHome, params] = await Promise.all([
    getHomeMonthData(userId, currentMonth, today),
    getHomeMonths(userId, today),
    getCategoryOptions(),
    getCouple(userId),
    getCoupleHomeMonthData(userId, currentMonth, today),
    searchParams,
  ]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <HomeShell
          initialView={parseHomeView(params[VIEW_PARAM])}
          today={today}
          currentMonth={currentMonth}
          months={months}
          current={{ individual: current, couple: coupleHome }}
          couple={couple}
          categories={categories}
          individualShortcuts={<HomeShortcuts />}
          coupleShortcuts={<HomeShortcuts showControl={false} planningHref={COUPLE_PLANNING_PATH} />}
        />
      </main>
    </>
  );
}
