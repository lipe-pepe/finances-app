// Visão do gráfico do Controle do casal, registrada no endereço como ?chart=<valor> (feature 017).
// Função pura, usada no cliente.

/** "people" = Quem gastou (padrão); "type" = Tipo de gasto (Essenciais, Livre e Tudo). */
export const COUPLE_CHART_VIEWS = ["people", "type"] as const;
export type CoupleChartView = (typeof COUPLE_CHART_VIEWS)[number];

export const DEFAULT_COUPLE_CHART_VIEW: CoupleChartView = "people";
export const COUPLE_CHART_VIEW_PARAM = "chart";

/** Visão a partir de `?chart=`; qualquer valor que não seja `type` abre "Quem gastou". */
export function parseCoupleChartView(value: unknown): CoupleChartView {
  return value === "type" ? "type" : DEFAULT_COUPLE_CHART_VIEW;
}
