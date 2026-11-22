"use client";
// Client Component: o envio da confirmação (estado de carregamento e erro) e a navegação depois
// dela dependem do navegador.

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSignedMoney } from "@/features/couple-planning/components/couple-split-card";
import { Row, SummaryCard } from "@/features/couple-planning/components/review-summary-cards";
import { StepFooter } from "@/features/couple-planning/components/step-footer";
import { confirmPersonalPlanning } from "@/features/personal-planning/actions";
import type { PersonalReviewData } from "@/features/personal-planning/queries";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import {
  HOME_INDIVIDUAL_SEARCH,
  HOME_PATH,
  PERSONAL_PLANNING_STEP_PATHS,
  PLANNING_PATH,
} from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";
import type { ReviewBlock } from "@/lib/personal-review";
import { getGoalsPercentage } from "@/lib/planning";
import { monthInSentence } from "@/lib/planning-month";

/**
 * Revisão do fluxo individual (feature 015, FR-012 e FR-013): só dados individuais, sem proporção,
 * parceiro nem gastos do casal. Mostra a renda, a divisão, o planejado e o que sobra de cada
 * momento e parte, com alerta quando o planejado passa do reservado.
 */
export function PersonalReviewStep({ data }: { data: PersonalReviewData }) {
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const { t, locale, formatMoney } = useI18n();
  const signedMoney = useSignedMoney();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);
  const { review } = data;

  async function confirm() {
    setPending(true);
    setMessageKey(null);
    let alreadyConfirmed = false;
    const outcome = await runAction(() => confirmPersonalPlanning({ month: data.month }), {
      router,
      // Depois de confirmar, volta para a aba Individual da Home (FR-015)
      onSuccess: () => router.push(`${localizedPath(HOME_PATH)}${HOME_INDIVIDUAL_SEARCH}`),
      onErrorCode: (code) => {
        if (code === "ALREADY_CONFIRMED") alreadyConfirmed = true;
      },
    });
    if (outcome.ok) return; // continua em carregamento até a Home abrir
    if (alreadyConfirmed) {
      router.push(localizedPath(PLANNING_PATH));
      return;
    }
    setPending(false);
    setMessageKey(outcome.messageKey ?? "couplePlanning.errors.saveFailed");
  }

  const essentialsPercentage = data.presentPercentage - data.freePercentage;
  const percentLabel = (percentage: number) =>
    t("personalPlanning.review.percentOfRevenue", { percentage });

  // Os blocos com o planejado acima do reservado, para os alertas (FR-013)
  const overBlocks: { name: string; block: ReviewBlock }[] = [
    { name: t("personalPlanning.review.presentMoment"), block: review.present },
    { name: t("parts.names.essentials"), block: review.essentials },
    { name: t("parts.names.free"), block: review.free },
    { name: t("personalPlanning.review.futureMoment"), block: review.future },
  ].filter((entry) => entry.block.excessCents > 0);

  const remainingRows: { name: string; block: ReviewBlock }[] = [
    { name: t("personalPlanning.review.presentMoment"), block: review.present },
    { name: t("parts.names.essentials"), block: review.essentials },
    { name: t("parts.names.free"), block: review.free },
    { name: t("personalPlanning.review.futureMoment"), block: review.future },
  ];

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">{t("personalPlanning.review.subtitle")}</p>
      <div className="grid gap-6 tablet:grid-cols-2">
        <SummaryCard
          title={t("personalPlanning.review.incomeCard", {
            month: monthInSentence(data.previousMonth, locale),
          })}
          editHref={localizedPath(PERSONAL_PLANNING_STEP_PATHS.income)}
        >
          <Row strong label={t("couplePlanning.income.total")} value={formatMoney(data.revenueCents)} />
        </SummaryCard>
        <SummaryCard
          title={t("personalPlanning.review.splitCard")}
          editHref={localizedPath(PERSONAL_PLANNING_STEP_PATHS.income)}
        >
          <Row
            label={`${t("personalPlanning.review.presentMoment")} · ${percentLabel(data.presentPercentage)}`}
            value={formatMoney(review.present.reservedCents)}
          />
          <Row
            label={`${t("parts.names.essentials")} · ${percentLabel(essentialsPercentage)}`}
            value={formatMoney(review.essentials.reservedCents)}
          />
          <Row
            label={`${t("parts.names.free")} · ${percentLabel(data.freePercentage)}`}
            value={formatMoney(review.free.reservedCents)}
          />
          <Row
            label={`${t("personalPlanning.review.futureMoment")} · ${percentLabel(getGoalsPercentage(data.presentPercentage))}`}
            value={formatMoney(review.future.reservedCents)}
          />
        </SummaryCard>
        <SummaryCard
          title={t("personalPlanning.review.plannedCard", { month: monthInSentence(data.month, locale) })}
          editHref={localizedPath(PERSONAL_PLANNING_STEP_PATHS.expenses)}
        >
          <Row label={t("couplePlanning.review.essentials")} value={formatMoney(data.essentialsCents)} />
          <Row label={t("couplePlanning.review.free")} value={formatMoney(data.freeCents)} />
          <Row label={t("couplePlanning.review.goals")} value={formatMoney(data.goalsCents)} />
          <Row
            strong
            label={t("couplePlanning.review.plannedTotal")}
            value={formatMoney(data.essentialsCents + data.freeCents + data.goalsCents)}
          />
        </SummaryCard>
        <section
          aria-label={t("personalPlanning.review.remaining")}
          className="flex flex-col gap-4 rounded-xl border bg-card p-5"
        >
          <h3 className="font-semibold">{t("personalPlanning.review.remaining")}</h3>
          <dl className="flex flex-col gap-2">
            {remainingRows.map(({ name, block }) => (
              <div key={name} className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">{name}</dt>
                <dd
                  className={`font-medium tabular-nums ${block.remainingCents < 0 ? "text-destructive" : ""}`}
                >
                  {signedMoney(block.remainingCents)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      {overBlocks.map(({ name, block }) => (
        <Alert key={name} variant="destructive" className="rounded-xl border-transparent bg-danger-soft px-4 py-3.5">
          <TriangleAlert />
          <AlertTitle>{t("personalPlanning.review.overTitle")}</AlertTitle>
          <AlertDescription>
            {t("personalPlanning.review.overDescription", { part: name, amount: formatMoney(block.excessCents) })}
          </AlertDescription>
        </Alert>
      ))}
      <StepFooter
        notice={t("personalPlanning.review.footerNote")}
        primaryLabel={t("couplePlanning.actions.confirm")}
        pendingLabel={t("couplePlanning.actions.confirming")}
        pending={pending}
        primaryType="button"
        onPrimary={() => void confirm()}
        errorKey={messageKey}
        secondary={
          <Button asChild variant="outline">
            <Link href={localizedPath(PERSONAL_PLANNING_STEP_PATHS.expenses)}>
              {t("couplePlanning.actions.back")}
            </Link>
          </Button>
        }
      />
    </div>
  );
}
