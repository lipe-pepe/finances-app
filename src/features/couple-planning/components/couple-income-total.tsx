"use client";
// Client Component: o total e a proporção acompanham os ganhos digitados na etapa em tempo real.

import { cn } from "cn";
import {
  ProportionBar,
  useSegmentLegend,
  type ProportionSegment,
} from "@/features/couple-planning/components/proportion-bar";
import { PERSON_TONE_BG_CLASSES } from "@/features/couple-planning/person-tone";
import { useI18n } from "@/i18n/i18n-provider";

type CoupleIncomeTotalProps = {
  totalCents: number;
  segments: ProportionSegment[];
};

/** Card "Renda total do casal": total, frase, barra de proporção e legenda (FR-014). */
export function CoupleIncomeTotal({ totalCents, segments }: CoupleIncomeTotalProps) {
  const { t, formatMoney } = useI18n();
  const legend = useSegmentLegend();

  return (
    <section
      aria-label={t("couplePlanning.income.coupleTotal")}
      className="flex flex-col gap-3 rounded-xl border-2 border-income bg-card p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-semibold">{t("couplePlanning.income.coupleTotal")}</h3>
        <p className="text-2xl font-bold tabular-nums">{formatMoney(totalCents)}</p>
      </div>
      <p className="text-sm text-muted-foreground">{t("couplePlanning.income.proportionNote")}</p>
      <ProportionBar segments={segments} />
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {segments.map((segment) => (
          <li key={segment.tone} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn("size-2.5 rounded-full", PERSON_TONE_BG_CLASSES[segment.tone])}
            />
            {legend(segment)}
          </li>
        ))}
      </ul>
    </section>
  );
}
