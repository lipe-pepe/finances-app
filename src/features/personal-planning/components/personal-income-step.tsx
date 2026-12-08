"use client";
// Client Component: a etapa é um formulário React Hook Form que guarda os ganhos e a divisão até o
// botão Salvar (uma ida ao servidor por salvamento), com o total ao vivo.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { CopyPreviousButton } from "@/features/couple-planning/components/copy-previous-button";
import { PlannedItemForm } from "@/features/couple-planning/components/planned-item-form";
import { PlannedItemList } from "@/features/couple-planning/components/planned-item-list";
import { StepFooter } from "@/features/couple-planning/components/step-footer";
import { UnsavedChangesDialog } from "@/features/couple-planning/components/unsaved-changes-dialog";
import { savePersonalIncome } from "@/features/personal-planning/actions";
import { PersonalAllocationFields } from "@/features/personal-planning/components/personal-allocation-fields";
import type { PersonalIncomeStepData } from "@/features/personal-planning/queries";
import { personalIncomeStepSchema } from "@/features/personal-planning/schemas";
import { useUnsavedChangesGuard } from "@/hooks/use-unsaved-changes-guard";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_PATH, PERSONAL_PLANNING_STEP_PATHS, PLANNING_PATH, withView } from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";
import { sumCents } from "@/lib/planning";
import { monthInSentence } from "@/lib/planning-month";

type PersonalIncomeStepProps = {
  month: string;
  previousMonth: string;
  initial: PersonalIncomeStepData;
};

type IncomeFormValues = {
  incomes: { name: string; amountCents: number }[];
  presentPercentage: number;
  freePercentage: number;
};

/**
 * Etapa Receita do fluxo individual (feature 015, FR-006 a FR-009): um bloco de renda e os dois
 * sliders da página Planejamento. Sem proporção nem renda do casal (FR-005).
 */
export function PersonalIncomeStep({ month, previousMonth, initial }: PersonalIncomeStepProps) {
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const { t, locale, formatMoney } = useI18n();
  const [messageKey, setMessageKey] = useState<string | null>(null);
  // Mantém o botão desativado enquanto a próxima etapa carrega, depois de salvar
  const [saved, setSaved] = useState(false);
  // Um ganho em edição no próprio item também conta como alteração não salva
  const [editing, setEditing] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { isSubmitting, isDirty },
  } = useForm<IncomeFormValues>({
    defaultValues: {
      incomes: initial.incomes.map((income) => ({ ...income })),
      presentPercentage: initial.presentPercentage,
      freePercentage: initial.freePercentage,
    },
  });
  const { fields, append, update, remove, replace } = useFieldArray({ control, name: "incomes" });
  const watched = useWatch({ control, name: "incomes" });
  const totalCents = sumCents((watched ?? []).map((income) => income.amountCents));

  const { pendingHref, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(
    !saved && (isDirty || editing),
  );

  const onSubmit = handleSubmit(async (values) => {
    setMessageKey(null);
    const parsed = personalIncomeStepSchema.safeParse({ month, ...values });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((entry) => entry.path[0] === "incomes");
      setMessageKey(issue?.message ?? "couplePlanning.errors.saveFailed");
      return;
    }
    let redirectTo: string | undefined;
    const outcome = await runAction(() => savePersonalIncome(parsed.data), {
      router,
      onValidationError: (fieldErrors) =>
        setMessageKey(fieldErrors.incomes?.[0] ?? "couplePlanning.errors.saveFailed"),
      onErrorCode: (code) => {
        // O casal foi formado ou o mês foi confirmado em outro lugar: segue para o fluxo certo
        if (code === "HAS_COUPLE") redirectTo = COUPLE_PLANNING_PATH;
        if (code === "ALREADY_CONFIRMED") redirectTo = withView(PLANNING_PATH, "individual");
      },
      onSuccess: () => {
        // Os valores salvos passam a ser o ponto de partida: a etapa deixa de estar "suja"
        reset(getValues());
        setSaved(true);
        router.push(localizedPath(PERSONAL_PLANNING_STEP_PATHS.expenses));
      },
    });
    if (redirectTo) {
      reset(getValues());
      setSaved(true);
      router.push(localizedPath(redirectTo));
      return;
    }
    if (outcome.messageKey) setMessageKey(outcome.messageKey);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground">
          {t("personalPlanning.income.subtitle", { month: monthInSentence(previousMonth, locale) })}
        </p>
        <p className="rounded-xl bg-income-soft px-4 py-3 text-sm text-income-ink">
          {t("couplePlanning.income.highlight", {
            previous: monthInSentence(previousMonth, locale),
            month: monthInSentence(month, locale),
          })}
        </p>
      </div>

      <section
        aria-labelledby="personal-income-title"
        className="flex flex-col gap-4 rounded-xl border bg-card p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 id="personal-income-title" className="font-semibold">
            {t("couplePlanning.steps.income")}
          </h3>
          <CopyPreviousButton
            items={initial.previousIncomes}
            previousMonth={previousMonth}
            onCopy={(items) => replace(items.map((item) => ({ ...item })))}
          />
        </div>
        <PlannedItemForm
          nameLabel={t("couplePlanning.income.itemName")}
          onAdd={(item) => append({ name: item.name, amountCents: item.amountCents })}
        />
        <PlannedItemList
          items={fields.map((field) => ({
            key: field.id,
            name: field.name,
            amountCents: field.amountCents,
          }))}
          emptyMessage={t("couplePlanning.income.empty")}
          onUpdate={(itemIndex, values) => update(itemIndex, values)}
          onRemove={(itemIndex) => remove(itemIndex)}
          onEditingChange={setEditing}
        />
        <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
          <span>{t("couplePlanning.income.total")}</span>
          <span className="tabular-nums">{formatMoney(totalCents)}</span>
        </div>
      </section>

      <section
        aria-labelledby="personal-split-title"
        className="flex flex-col gap-4 rounded-xl border bg-card p-5"
      >
        <h3 id="personal-split-title" className="font-semibold">
          {t("personalPlanning.income.splitTitle")}
        </h3>
        <PersonalAllocationFields
          revenueCents={totalCents}
          initialPresentPercentage={initial.presentPercentage}
          initialFreePercentage={initial.freePercentage}
          onChange={({ presentPercentage, freePercentage }) => {
            setValue("presentPercentage", presentPercentage, { shouldDirty: true });
            setValue("freePercentage", freePercentage, { shouldDirty: true });
          }}
        />
      </section>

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
