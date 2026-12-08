import "server-only";
import { redirect } from "next/navigation";
import { getCoupleContext, getCouplePlanningState } from "@/features/couple-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_PATH, withView } from "@/lib/app-routes";
import { flowRedirectPath, resolveFlowRedirect } from "@/lib/planning-flow";

/**
 * Proteção do fluxo do casal, chamada no começo de cada `page.tsx` (research R4): sem casal volta
 * à aba Casal da Home e, com o planejamento confirmado, vai ao Planejamento do casal.
 */
export async function guardCoupleFlow(userId: string, month: string): Promise<void> {
  const [couple, state, { localizePath }] = await Promise.all([
    getCoupleContext(userId),
    getCouplePlanningState(userId, month),
    getI18n(),
  ]);
  const target = resolveFlowRedirect({
    flow: "couple",
    hasCouple: couple !== null,
    confirmed: state?.confirmed ?? false,
  });
  if (target === "home") redirect(withView(localizePath(HOME_PATH), "couple"));
  if (target) redirect(localizePath(flowRedirectPath("couple", target)));
}
