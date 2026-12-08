// Aba da página de Planejamento do casal, registrada no endereço como ?tab=<valor> (feature 016).
// Este módulo NÃO pode ser "use client": as exportações de um arquivo "use client" viram referências
// de cliente no servidor, e a regra também é usada no servidor.

/** A página do casal não tem a aba Receita: só os dois momentos. */
export const COUPLE_PLAN_TABS = ["present", "future"] as const;
export type CouplePlanTab = (typeof COUPLE_PLAN_TABS)[number];

export const DEFAULT_COUPLE_PLAN_TAB: CouplePlanTab = "present";

/** Aba inicial a partir de `?tab=`; qualquer valor que não seja `future` abre o Momento Presente. */
export function parseCouplePlanTab(value: string | string[] | undefined): CouplePlanTab {
  return value === "future" ? "future" : DEFAULT_COUPLE_PLAN_TAB;
}
