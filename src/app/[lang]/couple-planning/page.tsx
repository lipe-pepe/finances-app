import { redirect } from "next/navigation";
import { guardCoupleFlow } from "@/features/couple-planning/guards";
import { getCouplePlanningState } from "@/features/couple-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_STEP_PATHS, HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { resolveCouplePlanningStep } from "@/lib/couple-planning-step";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// Entrada do fluxo (feature 012, research R9): só redireciona para a etapa certa do mês atual.
// Com o planejamento confirmado, o fluxo fecha e leva à página livre do casal (feature 015).
export default async function CouplePlanningEntryPage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  // Sem casal volta à Home; confirmado vai à página livre do casal (feature 015, FR-015b)
  await guardCoupleFlow(userId, month);
  const [state, { localizePath }] = await Promise.all([getCouplePlanningState(userId, month), getI18n()]);
  if (!state) {
    redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  }
  redirect(localizePath(COUPLE_PLANNING_STEP_PATHS[resolveCouplePlanningStep(state)]));
}
