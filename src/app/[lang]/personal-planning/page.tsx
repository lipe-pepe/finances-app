import { redirect } from "next/navigation";
import { guardPersonalFlow } from "@/features/personal-planning/guards";
import { getPersonalPlanningState } from "@/features/personal-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { PERSONAL_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { resolvePlanningStep } from "@/lib/planning-step";

// Entrada do fluxo individual (feature 015): só redireciona para a etapa certa do mês atual.
export default async function PersonalPlanningEntryPage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  // Com casal ou com o mês confirmado, o fluxo individual não abre (feature 015, FR-015a)
  await guardPersonalFlow(userId, month);
  const [state, { localizePath }] = await Promise.all([getPersonalPlanningState(userId, month), getI18n()]);
  redirect(localizePath(PERSONAL_PLANNING_STEP_PATHS[resolvePlanningStep(state)]));
}
