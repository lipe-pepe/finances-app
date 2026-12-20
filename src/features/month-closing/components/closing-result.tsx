"use client";
// Client Component: lê as traduções e a moeda do contexto; fica dentro das views de Fechamento (clientes).

import { CircleCheck, TriangleAlert } from "lucide-react";
import { cn } from "cn";
import { useI18n } from "@/i18n/i18n-provider";
import { usedLabel } from "@/lib/control-labels";
import type { ClosingResult as ClosingResultData } from "@/lib/month-closing";

type ClosingResultProps = {
  result: ClosingResultData;
  /** "couple" usa o plural ("Vocês…") */
  audience: "individual" | "couple";
};

/**
 * Bloco de resultado do Fechamento (FR-007, FR-008): a mensagem em estilo positivo ("economizou" e
 * "exatamente") ou de alerta ("além do planejado"), sempre com ícone e texto, mais Planejado, Gasto
 * e Usado. Sem subtítulo.
 */
export function ClosingResult({ result, audience }: ClosingResultProps) {
  const { t, formatMoney } = useI18n();
  const over = result.kind === "over";
  const messageKey =
    audience === "couple"
      ? { saved: "result.coupleSaved", exact: "result.coupleExact", over: "result.coupleOver" }[result.kind]
      : { saved: "result.saved", exact: "result.exact", over: "result.over" }[result.kind];
  const Icon = over ? TriangleAlert : CircleCheck;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl border p-5",
        over ? "border-destructive/30 bg-danger-soft" : "border-income/30 bg-income-soft",
      )}
    >
      <p
        role="status"
        className={cn(
          "flex items-start gap-2.5 text-xl font-semibold tracking-tight",
          over ? "text-destructive" : "text-income-ink",
        )}
      >
        <Icon aria-hidden="true" className="mt-1 size-5 shrink-0" />
        {t(`closing.${messageKey}`, { amount: formatMoney(result.amountCents) })}
      </p>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted-foreground">{t("closing.result.planned")}</dt>
          <dd className="font-semibold tabular-nums">{formatMoney(result.plannedCents)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted-foreground">{t("closing.result.spent")}</dt>
          <dd className="font-semibold tabular-nums">{formatMoney(result.spentCents)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted-foreground">{t("closing.result.used")}</dt>
          <dd className="font-semibold tabular-nums">{usedLabel(result.usedPercent)}</dd>
        </div>
      </dl>
    </div>
  );
}
