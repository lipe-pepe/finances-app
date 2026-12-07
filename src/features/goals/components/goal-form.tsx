"use client";
// Client Component: formulário com React Hook Form (estado, validação em tempo real, seletor de
// categoria controlado e envio) e alternância do modo de edição.

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGoal, updateGoal } from "@/features/goals/actions";
import { NO_CATEGORY, createGoalSchema, type GoalInput } from "@/features/goals/schemas";
import { GoalLinkChip, type GoalPrefill } from "@/features/lists/components/goal-link-chip";
import { useGoalPrefill } from "@/features/lists/components/use-goal-prefill";
import { useI18n } from "@/i18n/i18n-provider";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption, GoalItem } from "@/features/planning/queries";
import { applyFieldErrors, runAction } from "@/lib/handle-action-result";
import { centsToInputString } from "@/lib/money";

type GoalFormProps = { categories: CategoryOption[] } & (
  /** `prefill` vem do seletor da Lista de Metas (feature 023) */
  | { mode: "create"; prefill?: GoalPrefill }
  | { mode: "edit"; goal: GoalItem }
);

export function GoalForm(props: GoalFormProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  if (props.mode === "edit" && !editing) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("common.editLabel", { name: props.goal.name })}
        onClick={() => setEditing(true)}
      >
        <Pencil />
      </Button>
    );
  }

  return <GoalFormFields {...props} onDone={() => setEditing(false)} />;
}

// No formulário, NO_CATEGORY representa "sem categoria"
const EMPTY_VALUES: GoalInput = { name: "", amount: "", categoryId: NO_CATEGORY };

function GoalFormFields(props: GoalFormProps & { onDone: () => void }) {
  const router = useRouter();
  const { t, locale, currencySymbol } = useI18n();
  const fieldId = useId();
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const isEdit = props.mode === "edit";

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<GoalInput>({
    resolver: zodResolver(createGoalSchema(locale), undefined, { raw: true }),
    defaultValues: isEdit
      ? {
          name: props.goal.name,
          amount: centsToInputString(props.goal.amountCents, locale),
          categoryId: props.goal.categoryId ?? NO_CATEGORY,
        }
      : EMPTY_VALUES,
  });

  const prefill = props.mode === "create" ? props.prefill : undefined;
  const { link, clearLink } = useGoalPrefill(prefill, (value) => {
    reset({ name: value.name, amount: "", categoryId: value.categoryId ?? NO_CATEGORY });
    // Um tique depois: o menu do seletor ainda está fechando e prenderia o foco
    setTimeout(() => setFocus("amount"));
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormMessage(null);
    const outcome = await runAction(
      () => {
        // O idioma acompanha o valor para o servidor interpretar o número (feature 008)
        const input = { ...values, locale };
        if (isEdit) return updateGoal(props.goal.id, input);
        return createGoal({ ...input, ...(link ? { listItemId: link.id } : {}) });
      },
      {
        router,
        onValidationError: (fieldErrors) => applyFieldErrors(fieldErrors, setError),
        onSuccess: () => {
          if (isEdit) return props.onDone();
          clearLink();
          reset(EMPTY_VALUES);
        },
        // O item sumiu ou já está no mês: atualiza o seletor
        onErrorCode: (code) => {
          if (code === "LIST_ITEM_NOT_FOUND" || code === "LIST_ITEM_ALREADY_PLANNED") {
            clearLink();
            router.refresh();
          }
        },
      },
    );
    setFormMessage(outcome.messageKey);
  });

  const nameId = `${fieldId}-name`;
  const amountId = `${fieldId}-amount`;
  const categoryId = `${fieldId}-category`;

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem_11rem]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={nameId}>{t("goals.nameLabel")}</Label>
          <Input
            id={nameId}
            placeholder={t("goals.namePlaceholder")}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${nameId}-error` : undefined}
            {...register("name")}
          />
          <FormFieldError id={`${nameId}-error`} message={errors.name?.message} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={amountId}>{t("common.amountLabel", { symbol: currencySymbol() })}</Label>
          <Input
            id={amountId}
            inputMode="decimal"
            placeholder={t("common.amountPlaceholder")}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? `${amountId}-error` : undefined}
            {...register("amount")}
          />
          <FormFieldError id={`${amountId}-error`} message={errors.amount?.message} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={categoryId}>{t("goals.categoryLabel")}</Label>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <CategorySelect
                id={categoryId}
                value={field.value ?? NO_CATEGORY}
                onChange={field.onChange}
                onBlur={field.onBlur}
                categories={props.categories}
                emptyOption={{ value: NO_CATEGORY, label: t("categories.none") }}
                invalid={Boolean(errors.categoryId)}
                describedBy={errors.categoryId ? `${categoryId}-error` : undefined}
              />
            )}
          />
          <FormFieldError id={`${categoryId}-error`} message={errors.categoryId?.message} />
        </div>
      </div>
      {prefill && <GoalLinkChip link={link} onRemove={clearLink} />}
      {formMessage && (
        <p role="alert" className="text-sm text-destructive">
          {t(formMessage)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="section" disabled={isSubmitting}>
          {isSubmitting ? t("common.saving") : isEdit ? t("common.save") : t("goals.add")}
        </Button>
        {isEdit && (
          <Button type="button" variant="outline" onClick={props.onDone} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}
