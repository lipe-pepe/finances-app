import { COUPLE_CONTROL_PATH } from "@/lib/app-routes";

// Visão do gráfico do Controle do casal, registrada no endereço como ?chart=<valor> (feature 017).
// Este módulo NÃO pode ser "use client": a página (Server Component) chama parseCoupleChartView
// diretamente, e as exportações de um arquivo "use client" viram referências de cliente no servidor.

/** "people" = Quem gastou (padrão); "type" = Tipo de gasto (Essenciais, Livre e Tudo). */
export const COUPLE_CHART_VIEWS = ["people", "type"] as const;
export type CoupleChartView = (typeof COUPLE_CHART_VIEWS)[number];

export const DEFAULT_COUPLE_CHART_VIEW: CoupleChartView = "people";
export const COUPLE_CHART_VIEW_PARAM = "chart";

/** Visão a partir de `?chart=`; qualquer valor que não seja `type` abre "Quem gastou". */
export function parseCoupleChartView(value: unknown): CoupleChartView {
  return value === "type" ? "type" : DEFAULT_COUPLE_CHART_VIEW;
}

/** Endereço do Controle do casal para a visão ("Quem gastou" usa o endereço limpo). */
export function buildCoupleChartViewUrl(view: CoupleChartView): string {
  return view === DEFAULT_COUPLE_CHART_VIEW
    ? COUPLE_CONTROL_PATH
    : `${COUPLE_CONTROL_PATH}?${COUPLE_CHART_VIEW_PARAM}=${view}`;
}
