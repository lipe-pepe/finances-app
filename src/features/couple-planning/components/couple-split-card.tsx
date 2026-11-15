"use client";
// Client Component: lê textos e moeda do contexto de idioma; é desenhado dentro do ReviewStep.

import { cn } from "cn";
import { PERSON_TONE_BG_CLASSES } from "@/features/couple-planning/person-tone";
import type { CoupleReviewPerson } from "@/features/couple-planning/queries";
import { useI18n } from "@/i18n/i18n-provider";

/** "−R$ 250,00" para valores negativos (sinal de menos de verdade), "R$ 250,00" nos demais. */
export function useSignedMoney() {
  const { formatMoney } = useI18n();
  return (cents: number) => (cents < 0 ? `−${formatMoney(Math.abs(cents))}` : formatMoney(cents));
}

/**
 * Card de uma pessoa na "Divisão entre o casal": faixa na cor dela (cinza até a feature da cor,
 * R11), a porcentagem da renda, a parte no planejado e o restante da renda (FR-022).
 */
export function CoupleSplitCard({ person }: { person: CoupleReviewPerson }) {
  const { t, formatMoney } = useI18n();
  const signedMoney = useSignedMoney();
  const over = person.remainingCents < 0;

  return (
    <article
      aria-label={person.firstName}
      className="overflow-hidden rounded-xl border bg-card"
    >
      <div
        aria-hidden="true"
        className={cn("h-2", PERSON_TONE_BG_CLASSES[person.splitOrder])}
      />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h4 className="font-semibold">{person.firstName}</h4>
          <p className="text-sm text-muted-foreground">
            <span className="text-2xl font-bold text-foreground tabular-nums">{person.percent}%</span>{" "}
            {t("couplePlanning.review.incomePercent")}
          </p>
        </div>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">
              {t("couplePlanning.review.shareOf", { name: person.firstName })}
            </dt>
            <dd className="font-semibold tabular-nums">{formatMoney(person.shareCents)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">
              {t("couplePlanning.review.remainingOf", { name: person.firstName })}
            </dt>
            <dd className={cn("font-semibold tabular-nums", over && "text-destructive")}>
              {signedMoney(person.remainingCents)}
            </dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
