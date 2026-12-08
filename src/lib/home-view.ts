// Abas da Home (features 009 e 011): regra compartilhada entre a página (servidor), as abas
// (cliente) e a rota de aceite do convite.

import { COUPLE_PLANNING_PATH, PERSONAL_PLANNING_PATH, PLANNING_PATH, withView } from "@/lib/app-routes";

export const HOME_VIEWS = ["couple", "individual"] as const;
export type HomeViewOption = (typeof HOME_VIEWS)[number];

/** Parâmetro do endereço que escolhe a aba da Home (`couple` ou `individual`). */
export const VIEW_PARAM = "view";

/**
 * Aba inicial (feature 015, FR-001): um `?view=` válido vale; sem ele (ou com valor inválido), abre
 * a aba Casal para quem tem casal e a Individual para quem não tem.
 */
export function parseHomeView(value: unknown, hasCouple: boolean): HomeViewOption {
  if (value === "couple" || value === "individual") return value;
  return hasCouple ? "couple" : "individual";
}

/**
 * Destino do botão Planejar da aba Individual (feature 015, FR-003): sem casal, o fluxo individual;
 * com casal, o fluxo do casal enquanto não confirmado e a página Planejamento depois disso.
 */
export function resolveIndividualPlanHref(input: {
  hasCouple: boolean;
  coupleConfirmed?: boolean;
}): string {
  if (!input.hasCouple) return PERSONAL_PLANNING_PATH;
  return input.coupleConfirmed ? withView(PLANNING_PATH, "individual") : COUPLE_PLANNING_PATH;
}
