"use client";
// Client Component: série ativa, tooltip e cliques dependem de estado e eventos no navegador.

import { cn } from "cn";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { getSeriesBarWidths } from "@/lib/spending-series";

/** Uma série da barra: uma parte do Momento Presente ou uma pessoa do casal. */
export type UsageSeries = {
  key: string;
  /** Nome visível na legenda (uma pessoa sempre aparece com o primeiro nome) */
  label: string;
  /** Classe de cor do ponto e do trecho (token do tema) */
  dotClass: string;
  percent: number;
  spentCents: number;
  /** Nome acessível do botão da legenda */
  toggleLabel: string;
  /** Texto do tooltip do trecho e do botão */
  tooltip: string;
};

/** Entrada só da legenda, sem trecho na barra (ex.: "Juntos"). */
export type UsageLegendOnly = Omit<UsageSeries, "spentCents"> & { pressed: boolean };

type SeriesUsageBarProps = {
  series: UsageSeries[];
  /** Limite total que serve de base às larguras dos trechos */
  totalLimitCents: number;
  /** Chave da série ativa; null quando nenhuma filtra */
  active: string | null;
  onToggle: (key: string) => void;
  /** Nome do grupo de botões da legenda */
  groupLabel: string;
  /** Entrada extra na legenda (Juntos), pressionada quando nenhuma série filtra */
  together?: UsageLegendOnly;
};

/**
 * Barra de uso com um trecho por série (feature 006, FR-024–FR-030; generalizada na 014). Os
 * trechos respondem ao mouse e mostram o tooltip; o teclado e os leitores de tela usam a legenda,
 * com os mesmos botões alternáveis e alvos de 44 px (research R10).
 */
export function SeriesUsageBar({
  series,
  totalLimitCents,
  active,
  onToggle,
  groupLabel,
  together,
}: SeriesUsageBarProps) {
  const widths = getSeriesBarWidths(
    series.map((item) => item.spentCents),
    totalLimitCents,
  );

  const legendButtonClass = (pressed: boolean) =>
    cn(
      "flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm transition-colors hover:bg-muted",
      pressed ? "border-foreground bg-muted font-semibold ring-2 ring-ring" : "text-muted-foreground",
    );

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex flex-col gap-2">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted" data-testid="part-usage-track">
          {series.map((item, index) =>
            widths[index] > 0 ? (
              <Tooltip key={item.key}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-hidden="true"
                    tabIndex={-1}
                    data-testid={`part-segment-${item.key}`}
                    onClick={() => onToggle(item.key)}
                    className={cn(
                      "h-full shrink-0 border-x-2 border-background first:border-l-0 last:border-r-0",
                      item.dotClass,
                      active !== null && active !== item.key && "opacity-40",
                    )}
                    // A largura é um dado (proporção do gasto), não um valor de estilo fixo
                    style={{ width: `${widths[index]}%` }}
                  />
                </TooltipTrigger>
                <TooltipContent>{item.tooltip}</TooltipContent>
              </Tooltip>
            ) : null,
          )}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={groupLabel}>
          {series.map((item) => (
            <Tooltip key={item.key}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-pressed={active === item.key}
                  aria-label={item.toggleLabel}
                  onClick={() => onToggle(item.key)}
                  className={legendButtonClass(active === item.key)}
                >
                  <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", item.dotClass)} />
                  <span className="text-foreground">{item.label}</span>
                  <span className="tabular-nums">{item.percent}%</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>{item.tooltip}</TooltipContent>
            </Tooltip>
          ))}
          {together && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-pressed={together.pressed}
                  aria-label={together.toggleLabel}
                  onClick={() => onToggle(together.key)}
                  className={legendButtonClass(together.pressed)}
                >
                  <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", together.dotClass)} />
                  <span className="text-foreground">{together.label}</span>
                  <span className="tabular-nums">{together.percent}%</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>{together.tooltip}</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
