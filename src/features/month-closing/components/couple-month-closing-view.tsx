"use client";
// Client Component: usa o CoupleControlDashboard (filtros e visão do gráfico no navegador) e lê as
// traduções do contexto.

import { Lock } from "lucide-react";
import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import type { CoupleMonthControl } from "@/features/couple-control/queries";
import { ClosingPlanCta } from "@/features/month-closing/components/closing-plan-cta";
import { ClosingResult } from "@/features/month-closing/components/closing-result";
import { CoupleShares } from "@/features/month-closing/components/couple-shares";
import { SettlementCard } from "@/features/month-closing/components/settlement-card";
import { settlementOfMonth, sumPaidByUser } from "@/features/month-closing/settlement";
import { useI18n } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { getMonthRange } from "@/lib/calendar";
import { computeClosingResult } from "@/lib/month-closing";
import { sumActualCents } from "@/lib/spending";

type CoupleMonthClosingViewProps = {
  /** Controle do casal no mês fechado (gastos completos e limites por parte) */
  control: CoupleMonthControl;
  /** O acerto está marcado como acertado */
  settled: boolean;
  /** Mês novo a planejar, "YYYY-MM-01" */
  newMonth: string;
  /** O mês corrente já está planejado pelo casal (FR-030) */
  currentPlanned: boolean;
};

/**
 * Fechamento do mês na aba Casal (feature 025, FR-006): título com o total, aviso, resultado no
 * plural, "Cada um na sua parte", "Acerto entre vocês", gráfico com "Ver gráfico por", lista somente
 * leitura e o bloco "Planejar <mês novo>".
 */
export function CoupleMonthClosingView({
  control,
  settled,
  newMonth,
  currentPlanned,
}: CoupleMonthClosingViewProps) {
  const { t, formatMoney, formatMonth } = useI18n();
  const endDate = getMonthRange(control.month).last;
  const spentCents = sumActualCents(control.expenses);
  const result = computeClosingResult({ plannedCents: control.presentLimitCents, spentCents });
  const settlement = settlementOfMonth(control);
  const names = Object.fromEntries(control.people.map((person) => [person.userId, person.firstName]));

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          {t("closing.title", { month: formatMonth(control.month) })}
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
      <ClosingResult result={result} audience="couple" />
      <CoupleShares people={control.people} paidByUser={sumPaidByUser(control.expenses)} />
      <SettlementCard result={settlement} names={names} settled={settled} month={control.month} />
      <CoupleControlDashboard
        today={endDate}
        endDate={endDate}
        readOnly
        categories={control.categories}
        people={control.people}
        expenses={control.expenses}
        partPercentages={control.partPercentages}
        presentLimitCents={control.presentLimitCents}
        partLimitCents={control.partLimitCents}
      />
      <ClosingPlanCta newMonth={newMonth} href={COUPLE_PLANNING_PATH} currentPlanned={currentPlanned} />
    </div>
  );
}
