"use client";
// Client Component: lê as traduções do contexto e monta o link no idioma atual.

import { CalendarX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { lowerFirstInSentence, monthInSentence } from "@/lib/planning-month";

type NoPlanClosingProps = {
  /** Mês encerrado sem planejamento confirmado, "YYYY-MM-01" */
  month: string;
  /** Mês novo a planejar, "YYYY-MM-01" */
  newMonth: string;
  audience: "individual" | "couple";
  /** Destino do fluxo de planejamento da aba */
  href: string;
  /** O mês corrente já está planejado na aba: fica só a mensagem (FR-030) */
  currentPlanned: boolean;
};

/**
 * Mês encerrado sem planejamento confirmado na aba (feature 025, FR-005): só a mensagem e o botão
 * "Planejar <mês novo>", que some se o mês corrente já estiver planejado.
 */
export function NoPlanClosing({ month, newMonth, audience, href, currentPlanned }: NoPlanClosingProps) {
  const { t, locale, formatMonth } = useI18n();
  const localizedPath = useLocalizedPath();
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
      <CalendarX aria-hidden="true" className="size-6 shrink-0 text-muted-foreground" />
      <p role="status" className="text-lg font-medium">
        {t(`closing.noPlan.${audience}`, { month: lowerFirstInSentence(formatMonth(month), locale) })}
      </p>
      {!currentPlanned && (
        <Button asChild className="min-h-11 min-w-48">
          <Link href={localizedPath(href)}>
            {t("closing.planCta", { month: monthInSentence(newMonth, locale) })}
          </Link>
        </Button>
      )}
    </div>
  );
}
