import { redirect } from "next/navigation";
import { IncomeStep } from "@/features/couple-planning/components/income-step";
import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import {
  getCoupleIncomeStep,
  getCouplePlanningPeople,
  getCouplePlanningState,
} from "@/features/couple-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// Etapa 1 do planejamento do casal: Receita (feature 012). A etapa sempre abre.
export default async function CouplePlanningIncomePage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  const [people, state, income, { localizePath }] = await Promise.all([
    getCouplePlanningPeople(userId),
    getCouplePlanningState(userId, month),
    getCoupleIncomeStep(userId, month),
    getI18n(),
  ]);
  if (!people || !state || !income) {
    redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  }

  return (
    <>
      <PlanningTitle month={month} />
      <PlanningStepper state={state} current="income" />
      <IncomeStep month={month} previousMonth={state.previousMonth} people={people} initial={income} />
    </>
  );
}
