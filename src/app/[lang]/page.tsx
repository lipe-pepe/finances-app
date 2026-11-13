import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { HomeView } from "@/features/home/components/home-view";
import { getHomeMonthData, getHomeMonths } from "@/features/home/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { getCategoryOptions } from "@/features/planning/queries";
import { requireUserId } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { toPlanningMonth } from "@/lib/planning-month";

// Home (feature 009): o endereço inicial da plataforma. Renderiza no servidor o mês atual e a lista
// de meses; trocar de mês acontece na HomeView, sem mudar o endereço (FR-006).
export default async function HomePage() {
  const userId = await requireUserId();
  const today = getToday(new Date());
  const currentMonth = toPlanningMonth(today);
  const [current, months, categories] = await Promise.all([
    getHomeMonthData(userId, currentMonth, today),
    getHomeMonths(userId, today),
    getCategoryOptions(),
  ]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <HomeView
          today={today}
          currentMonth={currentMonth}
          months={months}
          current={current}
          categories={categories}
        />
        <HomeShortcuts />
      </main>
    </>
  );
}
