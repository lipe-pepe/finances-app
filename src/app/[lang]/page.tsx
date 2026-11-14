import { CouplePanel } from "@/features/couple/components/couple-panel";
import { getCouple } from "@/features/couple/queries";
import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { HomeView } from "@/features/home/components/home-view";
import { HomeViewTabs } from "@/features/home/components/home-view-tabs";
import { getHomeMonthData, getHomeMonths } from "@/features/home/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { getCategoryOptions } from "@/features/planning/queries";
import { requireUserId } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { parseHomeView, VIEW_PARAM } from "@/lib/home-view";
import { INVITE_ERROR_PARAM, parseInviteError } from "@/lib/invite-path";
import { toPlanningMonth } from "@/lib/planning-month";

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Home (features 009 e 011): o endereço inicial da plataforma. Renderiza no servidor o mês atual e a
// lista de meses; trocar de mês acontece na HomeView, sem mudar o endereço (FR-006). `?view=couple`
// abre a aba Casal; `?invite=<código>` traz a recusa do convite.
export default async function HomePage({ searchParams }: HomePageProps) {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const currentMonth = toPlanningMonth(today);
  const [current, months, categories, couple, params] = await Promise.all([
    getHomeMonthData(userId, currentMonth, today),
    getHomeMonths(userId, today),
    getCategoryOptions(),
    getCouple(userId),
    searchParams,
  ]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <HomeViewTabs
          initialView={parseHomeView(params[VIEW_PARAM])}
          couple={<CouplePanel couple={couple} inviteError={parseInviteError(params[INVITE_ERROR_PARAM])} />}
          individual={
            <>
              <HomeView
                today={today}
                currentMonth={currentMonth}
                months={months}
                current={current}
                categories={categories}
              />
              <HomeShortcuts />
            </>
          }
        />
      </main>
    </>
  );
}
