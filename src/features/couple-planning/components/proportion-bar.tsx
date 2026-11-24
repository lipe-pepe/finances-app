"use client";
// Client Component: a barra acompanha os valores digitados na etapa em tempo real (React Hook Form).

import { cn } from "cn";
import { useI18n } from "@/i18n/i18n-provider";
import { USER_COLOR_BG_CLASSES, type UserColor } from "@/lib/user-color";

export type ProportionSegment = {
  name: string;
  percent: number;
  amountCents: number;
  /** Cor da pessoa (feature 013) */
  color: UserColor;
  /** Chave estável do trecho: o `userId` da pessoa */
  key: string;
};

/** Texto "Ana 60% · R$ 9.000,00" de um trecho (legenda e nome acessível da barra). */
export function useSegmentLegend() {
  const { t, formatMoney } = useI18n();
  return (segment: ProportionSegment) =>
    t("couplePlanning.income.legend", {
      name: segment.name,
      percent: segment.percent,
      amount: formatMoney(segment.amountCents),
    });
}

/**
 * Barra de proporção da renda: um trecho por pessoa, com separador entre eles. Sem renda, só a
 * trilha vazia. O nome acessível traz os nomes e as porcentagens (FR-028).
 */
export function ProportionBar({ segments }: { segments: ProportionSegment[] }) {
  const { t } = useI18n();
  const legend = useSegmentLegend();
  const label = t("couplePlanning.income.barLabel", {
    legend: segments.map((segment) => legend(segment)).join(", "),
  });
  const visible = segments.filter((segment) => segment.percent > 0);

  return (
    <div
      role="img"
      aria-label={label}
      className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
    >
      {visible.map((segment) => (
        <span
          key={segment.key}
          data-testid={`proportion-segment-${segment.key}`}
          className={cn("h-full", USER_COLOR_BG_CLASSES[segment.color])}
          style={{ width: `${segment.percent}%` }}
        />
      ))}
    </div>
  );
}
