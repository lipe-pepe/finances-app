// Proteção dos fluxos de planejamento e da página livre do casal (feature 015, research R4).
// Função pura: quem chama (as páginas) transforma o destino em um `redirect`.

import { COUPLE_PLANNING_PATH, COUPLE_PLAN_PAGE_PATH, PLANNING_PATH } from "@/lib/app-routes";

export type FlowRedirect = "free-page" | "other-flow" | "home" | null;

export type FlowRedirectInput =
  | { flow: "personal"; hasCouple: boolean; confirmed?: boolean }
  | { flow: "couple"; hasCouple: boolean; confirmed?: boolean }
  | { flow: "couple-page"; hasCouple: boolean; confirmed?: boolean };

/**
 * Para onde a página deve levar, ou `null` quando ela pode abrir.
 *
 * - `personal` (fluxo individual): com casal → `"other-flow"` (fluxo do casal); confirmado →
 *   `"free-page"` (`/planning`).
 * - `couple` (fluxo do casal): sem casal → `"home"` (aba Casal); confirmado → `"free-page"`
 *   (`/planning/couple`).
 * - `couple-page` (página livre do casal): sem casal → `"home"`; casal não confirmado →
 *   `"other-flow"` (fluxo do casal).
 */
export function resolveFlowRedirect(input: FlowRedirectInput): FlowRedirect {
  const confirmed = input.confirmed === true;
  switch (input.flow) {
    case "personal":
      if (input.hasCouple) return "other-flow";
      return confirmed ? "free-page" : null;
    case "couple":
      if (!input.hasCouple) return "home";
      return confirmed ? "free-page" : null;
    case "couple-page":
      if (!input.hasCouple) return "home";
      return confirmed ? null : "other-flow";
  }
}

/**
 * Caminho (sem idioma) de cada destino de `resolveFlowRedirect`, por fluxo. O destino `"home"` fica
 * com quem chama, porque leva a Home com a aba Casal (`HOME_COUPLE_SEARCH`) depois do caminho.
 */
export function flowRedirectPath(
  flow: FlowRedirectInput["flow"],
  target: Exclude<FlowRedirect, "home" | null>,
): string {
  if (target === "other-flow") return COUPLE_PLANNING_PATH;
  // `free-page`: a página livre do fluxo (individual → Planejamento; casal → página do casal)
  return flow === "personal" ? PLANNING_PATH : COUPLE_PLAN_PAGE_PATH;
}
