"use client";
// Client Component: a etapa é um formulário React Hook Form que guarda as listas das duas pessoas
// até o botão Salvar (uma ida ao servidor por salvamento), com totais e proporção ao vivo.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { saveCoupleIncomes } from "@/features/couple-planning/actions";
import {
  CoupleIncomeTotal,
} from "@/features/couple-planning/components/couple-income-total";
import {
  PersonIncomeBlock,
  type IncomeStepValues,
} from "@/features/couple-planning/components/person-income-block";
import { StepFooter } from "@/features/couple-planning/components/step-footer";
import { UnsavedChangesDialog } from "@/features/couple-planning/components/unsaved-changes-dialog";
import type { CouplePersonIncome, CouplePlanningPerson } from "@/features/couple-planning/queries";
import { incomeStepSchema } from "@/features/couple-planning/schemas";
import { useUnsavedChangesGuard } from "@/hooks/use-unsaved-changes-guard";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_STEP_PATHS, withView, PLANNING_PATH } from "@/lib/app-routes";
import { splitCouplePlanning } from "@/lib/couple-split";
import { monthInSentence } from "@/lib/planning-month";
import { runAction } from "@/lib/handle-action-result";
import { sumCents } from "@/lib/planning";

type IncomeStepProps = {
  month: string;
  previousMonth: string;
  /** As duas pessoas, o usuário logado primeiro */
  people: [CouplePlanningPerson, CouplePlanningPerson];
  /** Renda salva de cada pessoa, na mesma ordem de `people` */
  initial: CouplePersonIncome[];
};

export function IncomeStep({ month, previousMonth, people, initial }: IncomeStepProps) {
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const { t, locale } = useI18n();
  const [messageKey, setMessageKey] = useState<string | null>(null);
  // Mantém o botão desativado enquanto a próxima etapa carrega, depois de salvar
  const [saved, setSaved] = useState(false);
  // Um ganho em edição no próprio item também conta como alteração não salva (FR-011)
  const [editing, setEditing] = useState<boolean[]>([false, false]);

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    formState: { isSubmitting, isDirty },
  } = useForm<IncomeStepValues>({
    defaultValues: {
      people: people.map((person) => ({
        userId: person.userId,
        incomes: (initial.find((entry) => entry.userId === person.userId)?.incomes ?? []).map(
          (income) => ({ ...income }),
        ),
      })),
    },
  });

  const { pendingHref, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(
    !saved && (isDirty || editing.some(Boolean)),
  );

  const watched = useWatch({ control, name: "people" });
  const incomeTotals = people.map((_, index) =>
    sumCents((watched?.[index]?.incomes ?? []).map((income) => income.amountCents)),
  );
  const totalCents = sumCents(incomeTotals);
  const firstIndex = people.findIndex((person) => person.splitOrder === 1);
  const secondIndex = people.findIndex((person) => person.splitOrder === 2);
  const split = splitCouplePlanning({
    first: { incomeCents: incomeTotals[firstIndex] },
    second: { incomeCents: incomeTotals[secondIndex] },
    plannedCents: 0,
  });
  const segments = people.map((person, index) => {
    const share = person.splitOrder === 1 ? split.first : split.second;
    return {
      name: person.firstName,
      percent: share.percent,
      amountCents: incomeTotals[index],
      color: person.color,
      key: person.userId,
    };
  });

  const onSubmit = handleSubmit(async (values) => {
    setMessageKey(null);
    const parsed = incomeStepSchema.safeParse({ month, people: values.people });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((entry) => entry.path[0] === "incomes");
      setMessageKey(issue?.message ?? "couplePlanning.errors.saveFailed");
      return;
    }
    let confirmedElsewhere = false;
    const outcome = await runAction(() => saveCoupleIncomes(parsed.data), {
      router,
      onErrorCode: (code) => {
        if (code === "ALREADY_CONFIRMED") confirmedElsewhere = true;
      },
      onValidationError: (fieldErrors) =>
        setMessageKey(fieldErrors.incomes?.[0] ?? "couplePlanning.errors.saveFailed"),
      onSuccess: () => {
        // Os valores salvos passam a ser o ponto de partida: a etapa deixa de estar "suja"
        reset(getValues());
        setSaved(true);
        router.push(localizedPath(COUPLE_PLANNING_STEP_PATHS.expenses));
      },
    });
    // O planejamento foi confirmado em outro lugar: segue para a aba Casal do Planejamento
    if (confirmedElsewhere) {
      reset(getValues());
      setSaved(true);
      router.push(localizedPath(withView(PLANNING_PATH, "couple")));
      return;
    }
    if (outcome.messageKey) setMessageKey(outcome.messageKey);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground">
          {t("couplePlanning.income.subtitle", { month: monthInSentence(previousMonth, locale) })}
        </p>
        <p className="rounded-xl bg-income-soft px-4 py-3 text-sm text-income-ink">
          {t("couplePlanning.income.highlight", {
            previous: monthInSentence(previousMonth, locale),
            month: monthInSentence(month, locale),
          })}
        </p>
      </div>
      <div className="grid gap-6 tablet:grid-cols-2">
        {people.map((person, index) => (
          <PersonIncomeBlock
            key={person.userId}
            index={index}
            person={person}
            control={control}
            previousIncomes={initial.find((entry) => entry.userId === person.userId)?.previousIncomes ?? []}
            previousMonth={previousMonth}
            onEditingChange={(editing) =>
              setEditing((current) => current.map((value, i) => (i === index ? editing : value)))
            }
          />
        ))}
      </div>
      <CoupleIncomeTotal totalCents={totalCents} segments={segments} />
      <StepFooter
        notice={t("couplePlanning.footer.editLater")}
        primaryLabel={t("couplePlanning.actions.save")}
        pendingLabel={t("couplePlanning.actions.saving")}
        pending={saved || isSubmitting}
        errorKey={messageKey}
      />
      <UnsavedChangesDialog open={pendingHref !== null} onStay={cancelDiscard} onLeave={confirmDiscard} />
    </form>
  );
}
