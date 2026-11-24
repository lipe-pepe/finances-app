import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { PersonalIncomeStep } from "@/features/personal-planning/components/personal-income-step";
import { guardPersonalFlow } from "@/features/personal-planning/guards";
import { getPersonalIncomeStep, getPersonalPlanningState } from "@/features/personal-planning/queries";
import { PERSONAL_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// Etapa 1 do planejamento individual: Receita (feature 015). A etapa sempre abre.
export default async function PersonalPlanningIncomePage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  // Com casal ou com o mês confirmado, o fluxo individual não abre (feature 015, FR-015a)
  await guardPersonalFlow(userId, month);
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
