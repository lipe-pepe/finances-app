import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { AllocationSection } from "@/features/allocation/components/allocation-section";
import { CouplePlanTabs } from "@/features/couple-planning/components/couple-plan-page/couple-plan-tabs";
import { getCouplePlanningStatus, getCouplePlanPageData } from "@/features/couple-planning/queries";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import { getCouple } from "@/features/couple/queries";
import { ExpenseSection } from "@/features/expenses/components/expense-section";
import { GoalSection } from "@/features/goals/components/goal-section";
import { UnplannedMonthCard } from "@/features/home/components/home-month-states";
import { IncomeSection } from "@/features/incomes/components/income-section";
import { PlanningListPicker } from "@/features/lists/components/planning-list-picker";
import { EMPTY_LIST_ITEMS, getListItems } from "@/features/lists/queries";
import { AppHeader } from "@/features/planning/components/app-header";
import { ConfirmPersonalPlanningButton } from "@/features/planning/components/confirm-personal-planning-button";
import { PlanMonthNotice } from "@/features/planning/components/plan-month-notice";
import { PlanningTabs } from "@/features/planning/components/planning-tabs";
import { getPlanningData } from "@/features/planning/queries";
import { ViewBackLink } from "@/features/view/components/view-back-link";
import { ViewPanels } from "@/features/view/components/view-panels";
import { ViewScope } from "@/features/view/components/view-scope";
import { ViewTitle } from "@/features/view/components/view-title";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { formatPlanningMonth, getCurrentPlanningMonth } from "@/lib/planning-month";

// Página Planejamento, com as abas Casal e Individual (feature 024). Os dois painéis são
// renderizados no servidor; a aba (?view=) e a parte (?tab=) vêm do endereço.
// Aba Casal: convite para formar casal, convite para planejar ou o planejamento confirmado.
// Aba Individual: na parte Receita, a divisão vem antes dos ganhos (feature 004).
export default async function PlanningPage() {
  const userId = await requireUserId();
  // O Planejamento sempre planeja o mês atual (feature 010, FR-002)
  const month = getCurrentPlanningMonth(new Date());
  const [data, listItems, couple, status, coupleData, coupleListItems, { t, locale }] =
    await Promise.all([
      getPlanningData(userId, month),
      // Listas dos seletores (features 021 e 023)
      getListItems(userId, "individual", month),
      getCouple(userId),
      getCouplePlanningStatus(userId, month),
      getCouplePlanPageData(userId, month),
      getListItems(userId, "couple", month),
      getI18n(),
    ]);
  const lists = listItems ?? EMPTY_LIST_ITEMS;
  const hasCouple = couple !== null;

  const couplePanel =
    !hasCouple || !coupleData ? (
      <NoPartnerCard />
    ) : !status?.confirmed ? (
      <UnplannedMonthCard month={month} href={COUPLE_PLANNING_PATH} />
    ) : (
      <CouplePlanTabs data={coupleData} listItems={coupleListItems ?? EMPTY_LIST_ITEMS} />
    );

  const individualPanel = (
    <AllocationProvider
      initialEssentialPercentage={data.essentialPercentage}
      initialFreePercentage={data.freePercentage}
    >
      <div className="flex flex-col gap-6">
        {!data.hasPlanning && (
          <div className="flex flex-col gap-3 tablet:flex-row tablet:items-center tablet:justify-between">
            <PlanMonthNotice month={month} />
            <ConfirmPersonalPlanningButton month={month} />
          </div>
        )}
        <PlanningTabs
          revenueCents={data.revenueCents}
          incomeCount={data.incomes.length}
          expensesTotalCents={data.expensesTotalCents}
          goalsTotalCents={data.goalsTotalCents}
          income={
            <>
              <AllocationSection revenueCents={data.revenueCents} />
              <IncomeSection incomes={data.incomes} revenueCents={data.revenueCents} />
            </>
          }
          present={
            <ExpenseSection
              expenses={data.expenses}
              categories={data.categories}
              expensesTotalCents={data.expensesTotalCents}
              expensesTotalCentsByPart={data.expensesTotalCentsByPart}
              revenueCents={data.revenueCents}
              coupleShare={data.coupleShare}
              listPickers={{
                essentials: (
                  <PlanningListPicker kind="pending" scope="individual" month={month} items={lists.pending} />
                ),
                free: (
                  <PlanningListPicker kind="wish" scope="individual" month={month} items={lists.wish} />
                ),
              }}
            />
          }
          future={
            <GoalSection
              goals={data.goals}
              categories={data.categories}
              goalsTotalCents={data.goalsTotalCents}
              revenueCents={data.revenueCents}
              coupleShare={data.coupleShare}
              goalListItems={lists.goal}
            />
          }
        />
      </div>
    </AllocationProvider>
  );

  return (
    <ViewScope hasCouple={hasCouple}>
      <AppHeader current="planning" />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
        <ViewBackLink />
        <ViewPanels
          ariaLabel={t("viewPages.planningTabsLabel")}
          leading={
            <ViewTitle
              couple={t("couplePlanPage.title")}
              individual={t("viewPages.planningTitle")}
              subtitle={formatPlanningMonth(month, locale)}
            />
          }
          couple={couplePanel}
          individual={individualPanel}
        />
      </main>
    </ViewScope>
  );
}
