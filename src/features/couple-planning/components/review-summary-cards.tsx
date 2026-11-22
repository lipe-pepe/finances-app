"use client";
// Client Component: lê textos e moeda do contexto de idioma; é desenhado dentro do ReviewStep.

import { Pencil } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { CoupleReview } from "@/features/couple-planning/queries";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { monthInSentence } from "@/lib/planning-month";

/** Card de resumo com o botão Editar; também usado na Revisão individual (feature 015). */
export function SummaryCard({
  title,
  editHref,
  children,
}: {
  title: string;
  editHref: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section aria-label={title} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <Button asChild variant="ghost" size="sm">
          <Link href={editHref} aria-label={`${t("common.edit")} — ${title}`}>
            <Pencil aria-hidden="true" />
            {t("common.edit")}
          </Link>
        </Button>
      </div>
      <dl className="flex flex-col gap-2">{children}</dl>
    </section>
  );
}

/** Linha rótulo/valor do card; também usada na Revisão individual (feature 015). */
export function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "border-t pt-3 font-semibold" : ""}`}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="tabular-nums font-medium">{value}</dd>
    </div>
  );
}

/** Cards "Renda de <mês anterior>" e "Planejado para <mês>", com Editar levando às etapas 1 e 2. */
export function ReviewSummaryCards({ review }: { review: CoupleReview }) {
  const { t, locale, formatMoney } = useI18n();
  const localizedPath = useLocalizedPath();

  return (
    <div className="grid gap-6 tablet:grid-cols-2">
      <SummaryCard
        title={t("couplePlanning.review.incomeCard", {
          month: monthInSentence(review.previousMonth, locale),
        })}
        editHref={localizedPath(COUPLE_PLANNING_STEP_PATHS.income)}
      >
        {review.people.map((person) => (
          <Row key={person.userId} label={person.firstName} value={formatMoney(person.incomeCents)} />
        ))}
        <Row
          strong
          label={t("couplePlanning.income.coupleTotal")}
          value={formatMoney(review.incomeTotalCents)}
        />
      </SummaryCard>
      <SummaryCard
        title={t("couplePlanning.review.plannedCard", { month: monthInSentence(review.month, locale) })}
        editHref={localizedPath(COUPLE_PLANNING_STEP_PATHS.expenses)}
      >
        <Row label={t("couplePlanning.review.essentials")} value={formatMoney(review.essentialsCents)} />
        <Row label={t("couplePlanning.review.free")} value={formatMoney(review.freeCents)} />
        <Row label={t("couplePlanning.review.goals")} value={formatMoney(review.goalsCents)} />
        <Row
          strong
          label={t("couplePlanning.review.plannedTotal")}
          value={formatMoney(review.plannedCents)}
        />
      </SummaryCard>
    </div>
  );
}
