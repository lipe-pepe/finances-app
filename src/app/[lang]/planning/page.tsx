import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { AllocationSection } from "@/features/allocation/components/allocation-section";
import { ExpenseSection } from "@/features/expenses/components/expense-section";
import { GoalSection } from "@/features/goals/components/goal-section";
import { IncomeSection } from "@/features/incomes/components/income-section";
import { AppHeader } from "@/features/planning/components/app-header";
import { PlanningTabs } from "@/features/planning/components/planning-tabs";
import { getPlanningData } from "@/features/planning/queries";
import { requireUserId } from "@/lib/auth";
import { PlanMonthNotice } from "@/features/planning/components/plan-month-notice";
import { PlanningHeading } from "@/features/planning/components/planning-heading";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { PLANNING_TAB_PARAM, parsePlanningTab } from "@/lib/planning-tab";

type PlanningPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Página Planejamento, renderizada no servidor a cada requisição. Na aba Receita, a divisão da
// receita vem antes dos ganhos (feature 004).
// A aba inicial vem do endereço (?tab=); as seções são Server Components passados ao
// PlanningTabs (cliente), que só controla qual delas aparece.
export default async function PlanningPage({ searchParams }: PlanningPageProps) {
  const userId = await requireUserId();
  // O Planejamento sempre planeja o mês atual (feature 010, FR-002)
  const month = getCurrentPlanningMonth(new Date());
  const [data, params] = await Promise.all([getPlanningData(userId, month), searchParams]);
  const initialTab = parsePlanningTab(params[PLANNING_TAB_PARAM]);

  return (
    <>
      <AppHeader current="planning" />
      <AllocationProvider
        initialEssentialPercentage={data.essentialPercentage}
        initialEducationPercentage={data.educationPercentage}
        initialFreePercentage={data.freePercentage}
      >
        <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
          <PlanningHeading month={month} />
          {!data.hasPlanning && <PlanMonthNotice month={month} />}
          <PlanningTabs
            initialTab={initialTab}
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
              />
            }
            future={
              <GoalSection
                goals={data.goals}
                categories={data.categories}
                goalsTotalCents={data.goalsTotalCents}
                revenueCents={data.revenueCents}
              />
            }
          />
        </main>
      </AllocationProvider>
    </>
  );
}
