"use client";
// Client Component: o valor planejado depende da porcentagem do slider em tempo real.

import { useAllocation } from "@/features/allocation/components/allocation-provider";
import { useI18n } from "@/i18n/i18n-provider";
import { calculatePlannedCents, getSectionPercentage, type PlanningSection } from "@/lib/planning";

type PlannedAmountProps = {
  section: PlanningSection;
  revenueCents: number;
};

/** Porcentagem e valor planejado de uma seção (receita × porcentagem, FR-015). */
export function PlannedAmount({ section, revenueCents }: PlannedAmountProps) {
  const { t, formatMoney } = useI18n();
  const { essentialPercentage } = useAllocation();
  const percentage = getSectionPercentage(section, essentialPercentage);
  const amount = (
    <span className="font-medium text-foreground tabular-nums">
      {formatMoney(calculatePlannedCents(revenueCents, percentage))}
    </span>
  );

  return (
    <p className="text-sm text-muted-foreground" data-testid={`planned-${section}`}>
      {t("allocation.plannedPrefix", { percentage })} {amount}
    </p>
  );
}
