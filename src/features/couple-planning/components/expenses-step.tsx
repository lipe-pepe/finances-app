"use client";
// Client Component: a etapa é um formulário React Hook Form que guarda as três listas até o
// botão Salvar (uma ida ao servidor por salvamento).

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { saveCouplePlannedExpenses } from "@/features/couple-planning/actions";
import { MomentCard } from "@/features/couple-planning/components/moment-card";
import {
  PlannedGroup,
  type ExpensesStepValues,
  type GroupName,
} from "@/features/couple-planning/components/planned-group";
import { StepFooter } from "@/features/couple-planning/components/step-footer";
import { UnsavedChangesDialog } from "@/features/couple-planning/components/unsaved-changes-dialog";
import type { CoupleExpensesLists } from "@/features/couple-planning/queries";
import { expensesStepSchema } from "@/features/couple-planning/schemas";
import type { CategoryOption } from "@/features/planning/queries";
import { useUnsavedChangesGuard } from "@/hooks/use-unsaved-changes-guard";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";
import { monthInSentence } from "@/lib/planning-month";

type ExpensesStepProps = {
  month: string;
  initial: CoupleExpensesLists;
  categories: CategoryOption[];
};

export function ExpensesStep({ month, initial, categories }: ExpensesStepProps) {
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const { t, locale } = useI18n();
  const [messageKey, setMessageKey] = useState<string | null>(null);
  // Mantém o botão desativado enquanto a Revisão carrega, depois de salvar
  const [saved, setSaved] = useState(false);
  // Um item em edição no próprio item também conta como alteração não salva (FR-011)
  const [editing, setEditing] = useState<Record<GroupName, boolean>>({
    essentials: false,
    free: false,
    goals: false,
  });

  const {
    control,
    handleSubmit,
    reset,
    getValues,
    formState: { isSubmitting, isDirty },
  } = useForm<ExpensesStepValues>({
    defaultValues: {
      essentials: initial.essentials.map((item) => ({ ...item })),
      free: initial.free.map((item) => ({ ...item })),
      goals: initial.goals.map((item) => ({ ...item })),
    },
  });

  const { pendingHref, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(
    !saved && (isDirty || Object.values(editing).some(Boolean)),
  );

  const onEditingChange = (group: GroupName) => (editing: boolean) =>
    setEditing((current) => (current[group] === editing ? current : { ...current, [group]: editing }));

  const onSubmit = handleSubmit(async (values) => {
    setMessageKey(null);
    // O servidor recebe só nome, valor e categoria (o nome da categoria é só para exibição)
    const strip = (items: ExpensesStepValues[GroupName]) =>
      items.map(({ name, amountCents, categoryId }) => ({ name, amountCents, categoryId }));
    const parsed = expensesStepSchema.safeParse({
      month,
      essentials: strip(values.essentials),
      free: strip(values.free),
      goals: strip(values.goals),
    });
    if (!parsed.success) {
      setMessageKey("couplePlanning.errors.saveFailed");
      return;
    }
    const outcome = await runAction(() => saveCouplePlannedExpenses(parsed.data), {
      router,
      onValidationError: () => setMessageKey("couplePlanning.errors.saveFailed"),
      onSuccess: () => {
        reset(getValues());
        setSaved(true);
        router.push(localizedPath(COUPLE_PLANNING_STEP_PATHS.review));
      },
    });
    if (outcome.messageKey) setMessageKey(outcome.messageKey);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <p className="text-muted-foreground">
        {t("couplePlanning.expenses.subtitle", { month: monthInSentence(month, locale) })}
      </p>
      <MomentCard
        tone="present"
        title={t("couplePlanning.expenses.presentTitle")}
        description={t("couplePlanning.expenses.presentDescription")}
      >
        <PlannedGroup
          name="essentials"
          control={control}
          title={t("couplePlanning.expenses.essentials")}
          dotClass="bg-part-essentials"
          nameLabel={t("couplePlanning.expenses.itemName")}
          categoryMode="required"
          categories={categories}
          emptyMessage={t("couplePlanning.expenses.essentialsEmpty")}
          totalLabel={t("couplePlanning.expenses.essentialsTotal")}
          onEditingChange={onEditingChange("essentials")}
        />
        <PlannedGroup
          name="free"
          control={control}
          title={t("couplePlanning.expenses.free")}
          dotClass="bg-part-free"
          nameLabel={t("couplePlanning.expenses.itemName")}
          categoryMode="required"
          categories={categories}
          emptyMessage={t("couplePlanning.expenses.freeEmpty")}
          totalLabel={t("couplePlanning.expenses.freeTotal")}
          onEditingChange={onEditingChange("free")}
        />
      </MomentCard>
      <MomentCard
        tone="future"
        title={t("couplePlanning.expenses.futureTitle")}
        description={t("couplePlanning.expenses.futureDescription")}
      >
        <PlannedGroup
          name="goals"
          control={control}
          title={t("couplePlanning.expenses.goals")}
          dotClass="bg-future"
          nameLabel={t("couplePlanning.expenses.goalName")}
          categoryMode="optional"
          categories={categories}
          emptyMessage={t("couplePlanning.expenses.goalsEmpty")}
          totalLabel={t("couplePlanning.expenses.goalsTotal")}
          onEditingChange={onEditingChange("goals")}
        />
      </MomentCard>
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
