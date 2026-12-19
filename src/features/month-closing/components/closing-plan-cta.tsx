"use client";
// Client Component: lê as traduções do contexto e monta o link no idioma atual.

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { monthInSentence } from "@/lib/planning-month";

type ClosingPlanCtaProps = {
  /** Mês novo a planejar, "YYYY-MM-01" */
  newMonth: string;
  /** Destino do fluxo de planejamento da aba (individual ou do casal) */
  href: string;
  /** O mês corrente já está planejado na aba: o bloco some (FR-030) */
  currentPlanned: boolean;
};

/** Bloco final do Fechamento com o botão "Planejar <mês novo>" (FR-006, FR-030). */
export function ClosingPlanCta({ newMonth, href, currentPlanned }: ClosingPlanCtaProps) {
  const { t, locale } = useI18n();
  const localizedPath = useLocalizedPath();
  if (currentPlanned) return null;
  return (
    <div className="flex justify-center border-t pt-7">
      <Button asChild className="min-h-11 min-w-48">
        <Link href={localizedPath(href)}>
          {t("closing.planCta", { month: monthInSentence(newMonth, locale) })}
        </Link>
      </Button>
    </div>
  );
}
