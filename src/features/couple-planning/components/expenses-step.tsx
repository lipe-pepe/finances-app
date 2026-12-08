"use client";
// Client Component: a etapa é um formulário React Hook Form que guarda as três listas até o
// botão Salvar (uma ida ao servidor por salvamento).

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { CopyPreviousButton } from "@/features/couple-planning/components/copy-previous-button";
import { MomentCard } from "@/features/couple-planning/components/moment-card";
import {
  PlannedGroup,
  type ExpensesStepValues,
  type GroupName,
} from "@/features/couple-planning/components/planned-group";
import { StepFooter } from "@/features/couple-planning/components/step-footer";
import { UnsavedChangesDialog } from "@/features/couple-planning/components/unsaved-changes-dialog";
import type { CoupleExpensesLists } from "@/features/couple-planning/queries";
import { expensesStepSchema, type ExpensesStepInput } from "@/features/couple-planning/schemas";
import type { ListItemsByKind } from "@/features/lists/queries";
import type { ListKind, ListScope } from "@/features/lists/schemas";
import type { CategoryOption } from "@/features/planning/queries";
import { useUnsavedChangesGuard } from "@/hooks/use-unsaved-changes-guard";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import type { ActionResult } from "@/lib/action-result";
import {
  COUPLE_PLANNING_STEP_PATHS,
  PLANNING_PATH,
  withView,
  type PlanningStepPaths,
} from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";
import { getPreviousPlanningMonth, monthInSentence } from "@/lib/planning-month";

type ExpensesStepProps = {
  month: string;
  initial: CoupleExpensesLists;
  /** Gastos e metas do mês anterior, para "Copiar dados anteriores" */
  previous?: CoupleExpensesLists;
  previousMonth?: string;
  categories: CategoryOption[];
  /** Salva a etapa: a action do casal ou a do individual (feature 015) */
  onSave: (input: ExpensesStepInput) => Promise<ActionResult<{ month: string }>>;
  /** Chave do subtítulo, com `{month}`; o do casal por padrão */
  subtitleKey?: string;
  /** Caminhos das etapas do fluxo; depois de salvar vai à Revisão deste fluxo */
  stepPaths?: PlanningStepPaths;
  /** Para onde levar quando o servidor devolve ALREADY_CONFIRMED ou HAS_COUPLE */
  errorRedirects?: Partial<Record<"ALREADY_CONFIRMED" | "HAS_COUPLE", string>>;
  /** Listas dos seletores (features 021 e 023); sem a prop, não há seletores */
  listItems?: { scope: ListScope; items: ListItemsByKind };
};

export function ExpensesStep({
  month,
  initial,
  previous = { essentials: [], free: [], goals: [] },
  previousMonth = getPreviousPlanningMonth(month),
  categories,
  onSave,
  subtitleKey = "couplePlanning.expenses.subtitle",
  stepPaths = COUPLE_PLANNING_STEP_PATHS,
  errorRedirects = { ALREADY_CONFIRMED: withView(PLANNING_PATH, "couple") },
  listItems,
}: ExpensesStepProps) {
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
    setValue,
    formState: { isSubmitting, isDirty },
  } = useForm<ExpensesStepValues>({
    defaultValues: {
      essentials: initial.essentials.map((item) => ({ ...item, listItemTotalCents: null })),
      free: initial.free.map((item) => ({ ...item, listItemTotalCents: null })),
      goals: initial.goals.map((item) => ({ ...item })),
    },
  });

  const { pendingHref, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(
    !saved && (isDirty || Object.values(editing).some(Boolean)),
  );

  // Os itens do Momento Presente do mês anterior, com o grupo de cada um
  const presentPrevious = [
    ...previous.essentials.map((item) => ({ group: "essentials" as const, item })),
    ...previous.free.map((item) => ({ group: "free" as const, item })),
  ];

  const pickerFor = (kind: ListKind) =>
    listItems && { kind, scope: listItems.scope, items: listItems.items[kind] };

  const onEditingChange = (group: GroupName) => (editing: boolean) =>
    setEditing((current) => (current[group] === editing ? current : { ...current, [group]: editing }));

  const onSubmit = handleSubmit(async (values) => {
    setMessageKey(null);
    // O nome da categoria é só para exibição; o item de origem vai nos três grupos e o "Total" só
    // nas metas (features 021 e 023)
    const strip = (items: ExpensesStepValues[GroupName]) =>
      items.map(({ name, amountCents, categoryId, listItemId }) => ({
        name,
        amountCents,
        categoryId,
        listItemId,
      }));
    const parsed = expensesStepSchema.safeParse({
      month,
      essentials: strip(values.essentials),
      free: strip(values.free),
      goals: values.goals.map(({ name, amountCents, categoryId, listItemId, listItemTotalCents }) => ({
        name,
        amountCents,
        categoryId,
        listItemId,
        listItemTotalCents,
      })),
    });
    if (!parsed.success) {
      setMessageKey("couplePlanning.errors.saveFailed");
      return;
    }
    let redirectTo: string | undefined;
    const outcome = await runAction(() => onSave(parsed.data), {
      router,
      onErrorCode: (code) => {
        if (code === "ALREADY_CONFIRMED" || code === "HAS_COUPLE") redirectTo = errorRedirects[code];
        // Um item do rascunho foi excluído: a mensagem aparece e a lista do seletor é atualizada
        if (code === "LIST_ITEM_NOT_FOUND") router.refresh();
      },
      onValidationError: () => setMessageKey("couplePlanning.errors.saveFailed"),
      onSuccess: () => {
        reset(getValues());
        setSaved(true);
        router.push(localizedPath(stepPaths.review));
      },
    });
    // O mês foi confirmado (ou o casal formado) em outro lugar: segue para o fluxo certo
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
      <p className="text-muted-foreground">
        {t(subtitleKey, { month: monthInSentence(month, locale) })}
      </p>
      <MomentCard
        tone="present"
        title={t("couplePlanning.expenses.presentTitle")}
        description={t("couplePlanning.expenses.presentDescription")}
        action={
          <CopyPreviousButton
            items={presentPrevious}
            previousMonth={previousMonth}
            onCopy={(entries) => {
              // Substitui as duas listas do card pelos itens do mês anterior (não soma)
              const pick = (group: "essentials" | "free") =>
                entries
                  .filter((entry) => entry.group === group)
                  .map((entry) => ({ ...entry.item, listItemTotalCents: null }));
              setValue("essentials", pick("essentials"), { shouldDirty: true });
              setValue("free", pick("free"), { shouldDirty: true });
            }}
          />
        }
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
          listPicker={pickerFor("pending")}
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
          listPicker={pickerFor("wish")}
        />
      </MomentCard>
      <MomentCard
        tone="future"
        title={t("couplePlanning.expenses.futureTitle")}
        description={t("couplePlanning.expenses.futureDescription")}
        action={
          <CopyPreviousButton
            items={previous.goals}
            previousMonth={previousMonth}
            // A cópia mantém a origem e o "Total" das metas (FR-018a)
            onCopy={(goals) =>
              setValue(
                "goals",
                goals.map((goal) => ({ ...goal })),
                { shouldDirty: true },
              )
            }
          />
        }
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
          listPicker={pickerFor("goal")}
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
