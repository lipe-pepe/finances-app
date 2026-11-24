"use client";
// Client Component: botões alternáveis cujo valor é o estado do painel (pai) que escolhe o gráfico.

import { useI18n } from "@/i18n/i18n-provider";
import { COUPLE_CHART_VIEWS, type CoupleChartView } from "@/lib/couple-chart-view";
import { cn } from "@/lib/utils";

type CoupleChartViewToggleProps = {
  value: CoupleChartView;
  onChange: (view: CoupleChartView) => void;
};

const OPTION_CLASSES =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
// A opção ativa se distingue pela borda grossa e pelo peso do texto, além da cor
const SELECTED_CLASSES = "border-2 border-foreground bg-foreground font-semibold text-background";
const IDLE_CLASSES = "bg-card font-medium text-foreground hover:bg-muted";

/** Seletor do gráfico do Controle do casal: "Quem gastou" ou "Tipo de gasto" (feature 017, FR-007). */
export function CoupleChartViewToggle({ value, onChange }: CoupleChartViewToggleProps) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t("coupleControl.chartView.label")} className="flex flex-wrap items-center gap-2">
      {COUPLE_CHART_VIEWS.map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          className={cn(OPTION_CLASSES, value === view ? SELECTED_CLASSES : IDLE_CLASSES)}
          onClick={() => onChange(view)}
        >
          {t(`coupleControl.chartView.${view}`)}
        </button>
      ))}
    </div>
  );
}
