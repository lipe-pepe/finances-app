"use client";
// Client Component: usa o ControlDashboard (filtros no navegador) e lê as traduções do contexto.

import { Lock } from "lucide-react";
import { ControlDashboard } from "@/features/control/components/control-dashboard";
import { ClosingPlanCta } from "@/features/month-closing/components/closing-plan-cta";
import { ClosingResult } from "@/features/month-closing/components/closing-result";
import type { HomeMonthData } from "@/features/home/queries";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { getMonthRange } from "@/lib/calendar";
import { computeClosingResult } from "@/lib/month-closing";
import { sumActualCents } from "@/lib/spending";

type MonthClosingViewProps = {
  /** Mês fechado com planejamento confirmado */
  data: HomeMonthData;
  categories: CategoryOption[];
  /** Mês novo a planejar, "YYYY-MM-01" */
  newMonth: string;
  /** O mês corrente já está planejado na aba (FR-030) */
  currentPlanned: boolean;
  /** Destino do Planejar da aba Individual */
  planHref: string;
};

/**
 * Fechamento do mês na aba Individual (feature 025, FR-006): título com o total gasto, aviso de mês
 * fechado, resultado, gráfico com filtros e lista somente leitura, e o bloco "Planejar <mês novo>".
 */
export function MonthClosingView({
  data,
  categories,
  newMonth,
  currentPlanned,
  planHref,
}: MonthClosingViewProps) {
  const { t, formatMoney, formatMonth } = useI18n();
  const endDate = getMonthRange(data.month).last;
  const spentCents = sumActualCents(data.actualExpenses);
  const result = computeClosingResult({
    plannedCents: data.limits.presentLimitCents,
    spentCents,
  });

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          {t("closing.title", { month: formatMonth(data.month) })}
        </h2>
        <p className="flex items-baseline gap-2 text-sm text-muted-foreground">
          {t("closing.totalLabel")}
          <strong className="text-display font-semibold tracking-tight text-foreground tabular-nums">
            {formatMoney(spentCents)}
          </strong>
        </p>
        <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm">
          <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          {t("closing.lockedNotice")}
        </p>
      </header>
      <ClosingResult result={result} audience="individual" />
      <ControlDashboard
        today={endDate}
        endDate={endDate}
        readOnly
        categories={categories}
        actualExpenses={data.actualExpenses}
        partPercentages={data.limits.partPercentages}
        presentLimitCents={data.limits.presentLimitCents}
        partLimitCents={data.limits.partLimitCents}
      />
      <ClosingPlanCta newMonth={newMonth} href={planHref} currentPlanned={currentPlanned} />
    </div>
  );
}
