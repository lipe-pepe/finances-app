import "server-only";
import { redirect } from "next/navigation";
import { getCoupleContext, getCouplePlanningState } from "@/features/couple-planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { flowRedirectPath, resolveFlowRedirect } from "@/lib/planning-flow";

async function resolveCoupleTarget(flow: "couple" | "couple-page", userId: string, month: string) {
  const [couple, state, { localizePath }] = await Promise.all([
    getCoupleContext(userId),
    getCouplePlanningState(userId, month),
    getI18n(),
  ]);
  const target = resolveFlowRedirect({
    flow,
    hasCouple: couple !== null,
    confirmed: state?.confirmed ?? false,
  });
  if (target === "home") redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  if (target) redirect(localizePath(flowRedirectPath(flow, target)));
}

/**
 * Proteção do fluxo do casal, chamada no começo de cada `page.tsx` (research R4): sem casal volta
 * à aba Casal da Home e, com o planejamento confirmado, vai à página livre do casal.
 */
export async function guardCoupleFlow(userId: string, month: string): Promise<void> {
  await resolveCoupleTarget("couple", userId, month);
}

/**
 * Proteção da página livre do casal (`/planning/couple`): sem casal volta à aba Casal da Home e,
 * com o planejamento ainda não confirmado, vai ao fluxo do casal.
 */
export async function guardCouplePlanPage(userId: string, month: string): Promise<void> {
  await resolveCoupleTarget("couple-page", userId, month);
}
