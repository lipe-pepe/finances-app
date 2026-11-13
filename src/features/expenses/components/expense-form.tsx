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
import { createExpense, updateExpense } from "@/features/expenses/actions";
import { createExpenseUpdateSchema, type ExpenseUpdateInput } from "@/features/expenses/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import type { PresentPart } from "@/lib/present-parts";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption, ExpenseItem } from "@/features/planning/queries";
import { applyFieldErrors, runAction } from "@/lib/handle-action-result";
import { centsToInputString } from "@/lib/money";

type ExpenseFormProps = { categories: CategoryOption[] } & (
  /** Criar: o gasto entra na parte selecionada na aba (feature 007, FR-011) */
  | { mode: "create"; part: PresentPart }
  /** Editar: a parte não muda (feature 007, FR-012) */
  | { mode: "edit"; expense: ExpenseItem }
);

export function ExpenseForm(props: ExpenseFormProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  if (props.mode === "edit" && !editing) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("common.editLabel", { name: props.expense.name })}
        onClick={() => setEditing(true)}
      >
        <Pencil />
      </Button>
    );
  }

  return <ExpenseFormFields {...props} onDone={() => setEditing(false)} />;
}

const EMPTY_VALUES: ExpenseUpdateInput = { name: "", amount: "", categoryId: "" };

function ExpenseFormFields(props: ExpenseFormProps & { onDone: () => void }) {
  const router = useRouter();
  const { t, locale, currencySymbol } = useI18n();
  const fieldId = useId();
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const isEdit = props.mode === "edit";
  const hasCategories = props.categories.length > 0;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseUpdateInput>({
    resolver: zodResolver(createExpenseUpdateSchema(locale), undefined, { raw: true }),
    defaultValues: isEdit
      ? {
          name: props.expense.name,
          amount: centsToInputString(props.expense.amountCents, locale),
          categoryId: props.expense.categoryId,
        }
      : EMPTY_VALUES,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormMessage(null);
    const outcome = await runAction(
      () =>
        isEdit
          ? updateExpense(props.expense.id, { ...values, locale })
          : // A parte é lida na hora de salvar: trocar de parte não apaga o que foi digitado
            createExpense({ ...values, part: props.part, locale }),
      {
        router,
        onValidationError: (fieldErrors) => applyFieldErrors(fieldErrors, setError),
        onSuccess: () => (isEdit ? props.onDone() : reset(EMPTY_VALUES)),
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
          <Label htmlFor={nameId}>{t("expenses.nameLabel")}</Label>
          <Input
            id={nameId}
            placeholder={t("expenses.namePlaceholder")}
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
          <Label htmlFor={categoryId}>{t("expenses.categoryLabel")}</Label>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <CategorySelect
                id={categoryId}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                categories={props.categories}
                invalid={Boolean(errors.categoryId)}
                describedBy={errors.categoryId ? `${categoryId}-error` : undefined}
                disabled={!hasCategories}
              />
            )}
          />
          <FormFieldError id={`${categoryId}-error`} message={errors.categoryId?.message} />
        </div>
      </div>
      {!hasCategories && (
        <p className="text-sm text-muted-foreground">{t("expenses.noCategories")}</p>
      )}
      {formMessage && (
        <p role="alert" className="text-sm text-destructive">
          {t(formMessage)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="section" disabled={isSubmitting || !hasCategories}>
          {isSubmitting ? t("common.saving") : isEdit ? t("common.save") : t("expenses.add")}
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
