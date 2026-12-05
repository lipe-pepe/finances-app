"use client";
// Client Component: o valor da parte e o alerta acompanham as porcentagens das partes em tempo
// real, durante o arraste dos sliders (features 006 e 007).

import { TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UsageBar } from "@/components/usage-bar";
import { useAllocation } from "@/features/allocation/components/allocation-provider";
import { PART_DOT_CLASSES } from "@/features/planning/components/part-colors";
import { useI18n } from "@/i18n/i18n-provider";
import { partExcessMessage, partName, partPlannedLabel } from "@/lib/part-labels";
import { getExcessCents, isOverBudget } from "@/lib/planning";
import { getPartCents, type PresentPart } from "@/lib/present-parts";
import { getUsageBarPercentage, getUsedPercentage } from "@/lib/spending";

type PartBudgetProps = {
  part: PresentPart;
  revenueCents: number;
  /** Soma dos gastos planejados da parte */
  plannedCents: number;
  /** Mostra o nome da parte; desligado quando o grupo logo abaixo já tem o título (feature 022) */
  showName?: boolean;
};

/** Planejado × valor da parte selecionada, com alerta quando ela é excedida (FR-009, FR-014). */
export function PartBudget({ part, revenueCents, plannedCents, showName = true }: PartBudgetProps) {
  const i18n = useI18n();
  const { parts } = useAllocation();
  const limit = getPartCents(revenueCents, parts)[part];
  const over = isOverBudget(plannedCents, limit);

  return (
    <div data-testid={`part-budget-${part}`} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        {showName && (
          <span className="flex items-center gap-2 font-semibold">
            <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", PART_DOT_CLASSES[part])} />
            {partName(i18n, part)}
          </span>
        )}
        <span className={cn("tabular-nums", over ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {partPlannedLabel(i18n, plannedCents, limit)}
        </span>
      </div>
      <UsageBar
        value={getUsageBarPercentage(getUsedPercentage(plannedCents, limit))}
        tone={over ? "danger" : `part-${part}`}
      />
      {over && (
        <Alert variant="destructive" className="rounded-xl border-transparent bg-danger-soft px-4 py-3.5">
          <TriangleAlert />
          <AlertTitle>{i18n.t("planning.overBudgetTitle")}</AlertTitle>
          <AlertDescription>{partExcessMessage(i18n, part, getExcessCents(plannedCents, limit))}.</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
