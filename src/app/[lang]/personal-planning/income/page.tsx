import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { PersonalIncomeStep } from "@/features/personal-planning/components/personal-income-step";
import { getPersonalIncomeStep, getPersonalPlanningState } from "@/features/personal-planning/queries";
import { PERSONAL_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// Etapa 1 do planejamento individual: Receita (feature 015). A etapa sempre abre.
export default async function PersonalPlanningIncomePage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  const [state, income] = await Promise.all([
    getPersonalPlanningState(userId, month),
    getPersonalIncomeStep(userId, month),
  ]);

  return (
    <>
      <PlanningTitle month={month} />
      <PlanningStepper state={state} current="income" stepPaths={PERSONAL_PLANNING_STEP_PATHS} />
      <PersonalIncomeStep month={month} previousMonth={state.previousMonth} initial={income} />
    </>
  );
}
