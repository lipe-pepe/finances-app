import { redirect } from "next/navigation";
import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { ReviewStep } from "@/features/couple-planning/components/review-step";
import { getCoupleReview, getCouplePlanningState } from "@/features/couple-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import {
  COUPLE_PLANNING_STEP_PATHS,
  HOME_COUPLE_SEARCH,
  HOME_PATH,
} from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { canOpenStep, resolveCouplePlanningStep } from "@/lib/couple-planning-step";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// Etapa 3 do planejamento do casal: Revisão (feature 012). Exige as duas etapas salvas; senão abre
// a primeira etapa não salva (FR-025).
export default async function CouplePlanningReviewPage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  const [state, review, { localizePath }] = await Promise.all([
    getCouplePlanningState(userId, month),
    getCoupleReview(userId, month),
    getI18n(),
  ]);
  if (!state || !review) {
    redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  }
  if (!canOpenStep(state, "review")) {
    redirect(localizePath(COUPLE_PLANNING_STEP_PATHS[resolveCouplePlanningStep(state)]));
  }

  return (
    <>
      <PlanningTitle month={month} />
      <PlanningStepper state={state} current="review" />
      <ReviewStep review={review} />
    </>
  );
}
