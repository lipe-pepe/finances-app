"use client";
// Client Component: o envio da confirmação (estado de carregamento e erro) e a navegação depois
// dela dependem do navegador.

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { confirmCouplePlanning } from "@/features/couple-planning/actions";
import { CoupleSplitCard } from "@/features/couple-planning/components/couple-split-card";
import { ReviewSummaryCards } from "@/features/couple-planning/components/review-summary-cards";
import { StepFooter } from "@/features/couple-planning/components/step-footer";
import type { CoupleReview } from "@/features/couple-planning/queries";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_STEP_PATHS, HOME_COUPLE_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";

export function ReviewStep({ review }: { review: CoupleReview }) {
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const { t, formatMoney } = useI18n();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setMessageKey(null);
    const outcome = await runAction(() => confirmCouplePlanning({ month: review.month }), {
      router,
      // Depois de confirmar, volta para a aba Casal da Home (FR-024)
      onSuccess: () => router.push(`${localizedPath(HOME_PATH)}${HOME_COUPLE_SEARCH}`),
    });
    if (outcome.ok) return; // continua em carregamento até a Home abrir
    setPending(false);
    setMessageKey(outcome.messageKey ?? "couplePlanning.errors.saveFailed");
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">{t("couplePlanning.review.subtitle")}</p>
      <ReviewSummaryCards review={review} />
      <section aria-labelledby="couple-split-title" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 id="couple-split-title" className="text-xl font-semibold">
            {t("couplePlanning.review.splitTitle")}
          </h3>
          <p className="text-sm text-muted-foreground">{t("couplePlanning.review.splitNote")}</p>
        </div>
        <div className="grid gap-6 tablet:grid-cols-2">
          {review.people.map((person) => (
            <CoupleSplitCard key={person.userId} person={person} />
          ))}
        </div>
      </section>
      {review.excessCents > 0 && (
        <Alert variant="destructive" className="rounded-xl border-transparent bg-danger-soft px-4 py-3.5">
          <TriangleAlert />
          <AlertTitle>{t("couplePlanning.review.overTitle")}</AlertTitle>
          <AlertDescription>
            {t("couplePlanning.review.overDescription", { amount: formatMoney(review.excessCents) })}
          </AlertDescription>
        </Alert>
      )}
      <StepFooter
        notice={t("couplePlanning.footer.editAfterConfirm")}
        primaryLabel={t("couplePlanning.actions.confirm")}
        pendingLabel={t("couplePlanning.actions.confirming")}
        pending={pending}
        primaryType="button"
        onPrimary={() => void confirm()}
        errorKey={messageKey}
        secondary={
          <Button asChild variant="outline">
            <Link href={localizedPath(COUPLE_PLANNING_STEP_PATHS.expenses)}>
              {t("couplePlanning.actions.back")}
            </Link>
          </Button>
        }
      />
    </div>
  );
}
