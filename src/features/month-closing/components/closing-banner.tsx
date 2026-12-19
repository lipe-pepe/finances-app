"use client";
// Client Component: o botão "Dispensar" chama a action e muda o mês mostrado pela Home.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { dismissMonthClosing } from "@/features/month-closing/actions";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { runAction } from "@/lib/handle-action-result";
import { monthInSentence } from "@/lib/planning-month";

type ClosingBannerProps = {
  view: "individual" | "couple";
  /** Mês que acabou, "YYYY-MM-01" */
  previousMonth: string;
  /** Mês novo a planejar, "YYYY-MM-01" */
  newMonth: string;
  /** Destino do fluxo de planejamento da aba */
  planHref: string;
  /** Chamado depois de dispensar: a Home passa ao mês corrente */
  onDismissed: () => void;
};

/**
 * Faixa do começo do mês (FR-024): "<mês> acabou. Hora de planejar <mês novo>.", com o botão
 * "Planejar <mês novo>" e a ação "Dispensar", lembrada por pessoa, aba e mês.
 */
export function ClosingBanner({ view, previousMonth, newMonth, planHref, onDismissed }: ClosingBannerProps) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);

  async function dismiss() {
    setPending(true);
    setMessageKey(null);
    const outcome = await runAction(() => dismissMonthClosing({ month: previousMonth, view }), {
      router,
      onSuccess: onDismissed,
    });
    setPending(false);
    if (!outcome.ok) setMessageKey(outcome.messageKey ?? "errors.generic");
  }

  const next = monthInSentence(newMonth, locale);
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-brand/30 bg-brand-soft px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-brand-ink">
          {t("closing.banner.text", {
            previous: monthInSentence(previousMonth, locale),
            next,
          })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild className="min-h-11">
            <Link href={localizedPath(planHref)}>{t("closing.planCta", { month: next })}</Link>
          </Button>
          <Button type="button" variant="ghost" className="min-h-11" disabled={pending} onClick={() => void dismiss()}>
            {t("closing.banner.dismiss")}
          </Button>
        </div>
      </div>
      {messageKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(messageKey)}
        </p>
      )}
    </div>
  );
}
