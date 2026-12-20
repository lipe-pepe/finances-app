import { getCoupleHomeMonthData } from "@/features/couple-home/queries";
import { getCouple } from "@/features/couple/queries";
import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { HomeShell } from "@/features/home/components/home-shell";
import {
  getHomeMonthBundle,
  getHomeMonthData,
  getHomeMonths,
  type HomeMonthBundle,
} from "@/features/home/queries";
import { getClosingDismissals, isPersonalPlanningConfirmed } from "@/features/month-closing/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { getCategoryOptions } from "@/features/planning/queries";
import { ViewScope } from "@/features/view/components/view-scope";
import { getCurrentUserSignupMonth, requireUserId } from "@/lib/auth";
import { getCouplePlanningStatus } from "@/features/couple-planning/queries";
import { HOME_MONTH_PARAM } from "@/lib/app-routes";
import { getToday } from "@/lib/calendar";
import { resolveIndividualPlanHref } from "@/lib/home-view";
import {
  parseRequestedClosingMonth,
  shouldOpenClosing,
  type HomeClosingFlags,
} from "@/lib/month-closing";
import { getPreviousPlanningMonth, toPlanningMonth } from "@/lib/planning-month";

// Home (features 009, 011 e 014): o endereço inicial da plataforma. Renderiza no servidor o mês atual e a
// lista de meses; trocar de mês acontece no HomeShell, sem mudar o endereço (FR-006). A aba inicial
// é a do casal para quem tem casal e a Individual para quem não tem; `?view=` escolhe a aba. `?month=`
// (feature 026, botão "Ver fechamento" dos emails) abre o Fechamento de um mês fechado da lista.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const userId = await requireUserId();
  const today = getToday(new Date());
  const currentMonth = toPlanningMonth(today);
  const previousMonth = getPreviousPlanningMonth(currentMonth);
  const [
    current,
    signupMonth,
    categories,
    couple,
    coupleHome,
    coupleStatus,
    previousPersonal,
    previousCoupleStatus,
    dismissals,
  ] = await Promise.all([
    getHomeMonthData(userId, currentMonth, today),
    getCurrentUserSignupMonth(),
    getCategoryOptions(),
    getCouple(userId),
    getCoupleHomeMonthData(userId, currentMonth, today),
    getCouplePlanningStatus(userId, currentMonth),
    isPersonalPlanningConfirmed(userId, previousMonth),
    getCouplePlanningStatus(userId, previousMonth),
    getClosingDismissals(userId, previousMonth),
  ]);

  // O select de mês começa no mês do cadastro (feature 025, FR-001)
  const months = getHomeMonths(today, signupMonth ?? currentMonth);
  const hasCouple = couple !== null;

  // Fechamento do começo do mês (feature 025, FR-023): por aba, o mês anterior foi confirmado, o
  // atual ainda não e a pessoa não dispensou. O mês anterior precisa estar na lista do select.
  const previousListed = months.includes(previousMonth);
  const currentPlanned = {
    individual: current.status === "open",
    couple: coupleStatus?.confirmed ?? false,
  };
  const closingFlags: HomeClosingFlags = {
    previousMonth,
    currentPlanned,
    autoClosing: {
      individual:
        previousListed &&
        shouldOpenClosing({
          previousConfirmed: previousPersonal,
          currentConfirmed: currentPlanned.individual,
          dismissed: dismissals.individual,
        }),
      couple:
        previousListed &&
        hasCouple &&
        shouldOpenClosing({
          previousConfirmed: previousCoupleStatus?.confirmed ?? false,
          currentConfirmed: currentPlanned.couple,
          dismissed: dismissals.couple,
        }),
    },
  };
  // `?month=YYYY-MM` de um mês fechado da lista abre nele, com prioridade sobre o Fechamento
  // automático; valor inválido, mês fora da lista, corrente ou futuro é ignorado (feature 026, R8)
  const requestedMonth = parseRequestedClosingMonth(params[HOME_MONTH_PARAM], months, currentMonth);
  // Com o Fechamento automático em alguma aba, o mês anterior já vem carregado para abrir sem espera
  const previousBundle =
    closingFlags.autoClosing.individual || closingFlags.autoClosing.couple
      ? await getHomeMonthBundle(userId, previousMonth, today)
      : null;
  const requestedBundle = requestedMonth
    ? requestedMonth === previousMonth && previousBundle
      ? previousBundle
      : await getHomeMonthBundle(userId, requestedMonth, today)
    : null;
  const initialLoaded: Record<string, HomeMonthBundle> = {};
  if (previousBundle) initialLoaded[previousMonth] = previousBundle;
  if (requestedMonth && requestedBundle) initialLoaded[requestedMonth] = requestedBundle;
  // O Planejar da aba Individual vai ao fluxo certo para cada caso (feature 015, FR-003)
  const individualPlanHref = resolveIndividualPlanHref({
    hasCouple,
    coupleConfirmed: coupleStatus?.confirmed ?? false,
  });

  return (
    <ViewScope hasCouple={hasCouple}>
      <AppHeader current={null} />
      <main className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-6 pb-28 tablet:px-6 tablet:py-8">
        <HomeShell
          today={today}
          currentMonth={currentMonth}
          months={months}
          current={{ individual: current, couple: coupleHome, coupleClosing: null, settled: false }}
          couple={couple}
          categories={categories}
          individualPlanHref={individualPlanHref}
          individualShortcuts={<HomeShortcuts view="individual" />}
          coupleShortcuts={<HomeShortcuts view="couple" />}
          closingFlags={closingFlags}
          initialLoaded={initialLoaded}
          initialMonth={requestedMonth}
        />
      </main>
    </ViewScope>
  );
}
