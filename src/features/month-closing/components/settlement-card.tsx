"use client";
// Client Component: o botão chama a action de marcar ou desfazer e mostra o estado otimista, com
// volta ao estado anterior em caso de erro.

import { Handshake } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { markCoupleSettlement, undoCoupleSettlement } from "@/features/month-closing/actions";
import { useI18n } from "@/i18n/i18n-provider";
import type { ActionResult } from "@/lib/action-result";
import type { CoupleSettlementResult } from "@/lib/couple-settlement";
import { runAction } from "@/lib/handle-action-result";

type SettlementCardProps = {
  result: CoupleSettlementResult;
  /** Primeiro nome de cada pessoa, por usuário */
  names: Record<string, string>;
  /** O acerto já está marcado como acertado */
  settled: boolean;
  /** Mês fechado, "YYYY-MM-01" */
  month: string;
};

/**
 * Card "Acerto entre vocês" (FR-017 a FR-022): quem deve quanto a quem, com a origem de cada valor e
 * "Marcar como acertado"; acertado, fica discreto com "Desfazer". Sem acerto ou zerado, não há botão.
 * Nunca mostra a fórmula, nem quem marcou ou quando.
 */
export function SettlementCard({ result, names, settled, month }: SettlementCardProps) {
  const { t, formatMoney } = useI18n();
  const router = useRouter();
  const [isSettled, setIsSettled] = useState(settled);
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);
  // O servidor manda o estado atual ao recarregar: acompanha a mudança vinda das props
  const [seenProp, setSeenProp] = useState(settled);
  if (seenProp !== settled) {
    setSeenProp(settled);
    setIsSettled(settled);
  }

  async function toggle(next: boolean) {
    const previous = isSettled;
    setIsSettled(next);
    setPending(true);
    setMessageKey(null);
    const outcome = await runAction<void>(
      () => (next ? markCoupleSettlement({ month }) : undoCoupleSettlement({ month })) as Promise<ActionResult<void>>,
      { router },
    );
    setPending(false);
    if (!outcome.ok) {
      setIsSettled(previous);
      setMessageKey(outcome.messageKey ?? "errors.generic");
    }
  }

  if (result.kind === "none" || result.kind === "zeroed") {
    return (
      <section aria-labelledby="closing-settlement-title" className="flex flex-col gap-2 rounded-xl border bg-card p-5">
        <h3 id="closing-settlement-title" className="sr-only">
          {t("closing.settlement.title")}
        </h3>
        <p role="status" className="flex items-center gap-2 text-lg font-semibold">
          <Handshake aria-hidden="true" className="size-5 shrink-0 text-brand" />
          {t(result.kind === "none" ? "closing.settlement.none" : "closing.settlement.zeroed")}
        </p>
        {result.kind === "zeroed" && <OriginLines result={result} names={names} />}
      </section>
    );
  }

  const debtor = names[result.debtorId] ?? "";
  const creditor = names[result.creditorId] ?? "";
  const amount = formatMoney(result.amountCents);

  if (isSettled) {
    return (
      <section aria-labelledby="closing-settlement-title" className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-4">
        <h3 id="closing-settlement-title" className="text-sm font-medium text-muted-foreground">
          {t("closing.settlement.settledTitle")}
        </h3>
        <p className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold">
            {t("closing.settlement.paid", { debtor, amount, creditor })}
          </span>
          <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => void toggle(false)}>
            {t("closing.settlement.undo")}
          </Button>
        </p>
        {messageKey && (
          <p role="alert" className="text-sm text-destructive">
            {t(messageKey)}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="closing-settlement-title"
      className="flex flex-col gap-4 rounded-xl border border-brand/30 bg-brand-soft p-5"
    >
      <h3 id="closing-settlement-title" className="text-lg font-semibold">
        {t("closing.settlement.title")}
      </h3>
      <p className="flex items-center gap-2 text-xl font-semibold tracking-tight text-brand-ink">
        <Handshake aria-hidden="true" className="size-5 shrink-0" />
        {t("closing.settlement.owes", { debtor, amount, creditor })}
      </p>
      <OriginLines result={result} names={names} />
      <Button type="button" className="min-h-11 self-start" disabled={pending} onClick={() => void toggle(true)}>
        {t("closing.settlement.markSettled")}
      </Button>
      {messageKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(messageKey)}
        </p>
      )}
    </section>
  );
}

/** Linhas de origem: quem passou da parte e quanto, e a diferença quando os dois passaram. */
function OriginLines({
  result,
  names,
}: {
  result: Exclude<CoupleSettlementResult, { kind: "none" }>;
  names: Record<string, string>;
}) {
  const { t, formatMoney } = useI18n();
  return (
    <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
      {result.lines.map((line) => (
        <li key={line.toUserId}>
          {t("closing.settlement.origin", {
            name: names[line.toUserId] ?? "",
            amount: formatMoney(line.excessCents),
          })}
        </li>
      ))}
      {result.kind === "debt" && result.lines.length > 1 && (
        <li className="font-medium text-foreground">
          {t("closing.settlement.difference", { amount: formatMoney(result.amountCents) })}
        </li>
      )}
    </ul>
  );
}
