import { redirect } from "next/navigation";
import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { savePersonalPlannedExpenses } from "@/features/personal-planning/actions";
import { guardPersonalFlow } from "@/features/personal-planning/guards";
import { getPersonalExpensesStep, getPersonalPlanningState } from "@/features/personal-planning/queries";
import { EMPTY_LIST_ITEMS, getListItems } from "@/features/lists/queries";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_PATH, PERSONAL_PLANNING_STEP_PATHS, PLANNING_PATH, withView } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { canOpenStep, resolvePlanningStep } from "@/lib/planning-step";

// Etapa 2 do planejamento individual: Gastos planejados (feature 015). Exige a Receita salva; senão
// abre a primeira etapa não salva.
export default async function PersonalPlanningExpensesPage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  // Com casal ou com o mês confirmado, o fluxo individual não abre (feature 015, FR-015a)
  await guardPersonalFlow(userId, month);
  const [state, data, listItems, { localizePath }] = await Promise.all([
    getPersonalPlanningState(userId, month),
    getPersonalExpensesStep(userId, month),
    // Desejos individuais do seletor dos gastos livres (feature 021)
    getListItems(userId, "individual", month),
    getI18n(),
  ]);
  if (!canOpenStep(state, "expenses")) {
    redirect(localizePath(PERSONAL_PLANNING_STEP_PATHS[resolvePlanningStep(state)]));
  }

  return (
    <>
      <PlanningTitle month={month} />
      <PlanningStepper state={state} current="expenses" stepPaths={PERSONAL_PLANNING_STEP_PATHS} />
      <ExpensesStep
        month={month}
        initial={data.current}
        previous={data.previous}
        previousMonth={state.previousMonth}
        categories={data.categories}
        onSave={savePersonalPlannedExpenses}
        subtitleKey="personalPlanning.expenses.subtitle"
        stepPaths={PERSONAL_PLANNING_STEP_PATHS}
        errorRedirects={{ ALREADY_CONFIRMED: withView(PLANNING_PATH, "individual"), HAS_COUPLE: COUPLE_PLANNING_PATH }}
        listItems={{ scope: "individual", items: listItems ?? EMPTY_LIST_ITEMS }}
      />
    </>
  );
}
