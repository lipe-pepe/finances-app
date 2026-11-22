// Proteção dos fluxos de planejamento e da página livre do casal (feature 015, research R4).
// Função pura: quem chama (as páginas) transforma o destino em um `redirect`.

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
