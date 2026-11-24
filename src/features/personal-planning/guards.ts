import "server-only";
import { redirect } from "next/navigation";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { getPersonalPlanningState } from "@/features/personal-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { flowRedirectPath, resolveFlowRedirect } from "@/lib/planning-flow";

/**
 * Proteção do fluxo individual, chamada no começo de cada `page.tsx` (research R4; layouts não
 * re-renderizam na navegação): com casal vai ao fluxo do casal e, com o mês confirmado, vai à
 * página Planejamento. Redireciona; quando o fluxo pode abrir, não faz nada.
 */
export async function guardPersonalFlow(userId: string, month: string): Promise<void> {
  const [state, couple, { localizePath }] = await Promise.all([
    getPersonalPlanningState(userId, month),
    getCoupleContext(userId),
    getI18n(),
  ]);
  const target = resolveFlowRedirect({ flow: "personal", hasCouple: couple !== null, confirmed: state.confirmed });
  if (target === "home") redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  if (target) redirect(localizePath(flowRedirectPath("personal", target)));
}
