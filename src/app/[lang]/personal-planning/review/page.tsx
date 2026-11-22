import { redirect } from "next/navigation";
import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { PersonalReviewStep } from "@/features/personal-planning/components/personal-review-step";
import { getPersonalPlanningState, getPersonalReviewData } from "@/features/personal-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { PERSONAL_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { canOpenStep, resolvePlanningStep } from "@/lib/planning-step";

// Etapa 3 do planejamento individual: Revisão (feature 015, FR-014). Exige as duas etapas salvas;
// senão abre a primeira etapa não salva.
export default async function PersonalPlanningReviewPage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  const [state, data, { localizePath }] = await Promise.all([
    getPersonalPlanningState(userId, month),
    getPersonalReviewData(userId, month),
    getI18n(),
  ]);
  if (!canOpenStep(state, "review")) {
    redirect(localizePath(PERSONAL_PLANNING_STEP_PATHS[resolvePlanningStep(state)]));
  }

  return (
    <>
      <PlanningTitle month={month} />
      <PlanningStepper state={state} current="review" stepPaths={PERSONAL_PLANNING_STEP_PATHS} />
      <PersonalReviewStep data={data} />
    </>
  );
}
