// Proteção dos fluxos de planejamento (feature 015, research R4).
// Função pura: quem chama (as páginas) transforma o destino em um `redirect`.

import { COUPLE_PLANNING_PATH, PLANNING_PATH, withView } from "@/lib/app-routes";

export type FlowRedirect = "free-page" | "other-flow" | "home" | null;

export type FlowRedirectInput = { flow: "personal" | "couple"; hasCouple: boolean; confirmed?: boolean };

/**
 * Para onde a página deve levar, ou `null` quando ela pode abrir.
 *
 * - `personal` (fluxo individual): com casal → `"other-flow"` (fluxo do casal); confirmado →
 *   `"free-page"` (`/planning`, aba Individual).
 * - `couple` (fluxo do casal): sem casal → `"home"` (aba Casal); confirmado → `"free-page"`
 *   (`/planning`, aba Casal).
 */
export function resolveFlowRedirect(input: FlowRedirectInput): FlowRedirect {
  const confirmed = input.confirmed === true;
  if (input.flow === "personal") {
    if (input.hasCouple) return "other-flow";
  } else if (!input.hasCouple) {
    return "home";
  }
  return confirmed ? "free-page" : null;
}

/**
 * Caminho (sem idioma) de cada destino de `resolveFlowRedirect`, por fluxo. O destino `"home"` fica
 * com quem chama, porque a Home localizada não leva barra antes da aba.
 */
export function flowRedirectPath(
  flow: FlowRedirectInput["flow"],
  target: Exclude<FlowRedirect, "home" | null>,
): string {
  if (target === "other-flow") return COUPLE_PLANNING_PATH;
  return withView(PLANNING_PATH, flow === "personal" ? "individual" : "couple");
}
