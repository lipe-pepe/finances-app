"use client";
// Client Component: formulário com React Hook Form (estado, validação em tempo real e envio), aviso
// rápido (toast) e alternância do modo de edição na própria linha.

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption } from "@/features/planning/queries";
import { createListItem, updateListItem } from "@/features/lists/actions";
import type { ListItem } from "@/features/lists/queries";
import { NO_CATEGORY } from "@/features/goals/schemas";
import { createListItemSchema, type ListKind, type ListScope } from "@/features/lists/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { applyFieldErrors, runAction } from "@/lib/handle-action-result";
import { centsToInputString } from "@/lib/money";

type ListItemFormProps = {
  kind: ListKind;
  scope: ListScope;
  /** Opções do campo de categoria (opcional só em metas, feature 023) */
  categories: CategoryOption[];
} & (
  | { mode: "create" }
  /** Editar: abre na própria linha */
  | { mode: "edit"; item: ListItem }
);

/** Campos digitados (o tipo vem da seção e o escopo vem da aba). */
type ListItemFormValues = { name: string; amount: string; categoryId: string; url?: string };

const EMPTY_VALUES: ListItemFormValues = { name: "", amount: "", categoryId: "", url: "" };
const NOT_FOUND_MESSAGE = "lists.errors.notFound";

export function ListItemForm(props: ListItemFormProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  if (props.mode === "edit" && !editing) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("common.editLabel", { name: props.item.name })}
        onClick={() => setEditing(true)}
      >
        <Pencil />
      </Button>
    );
  }

  return <ListItemFormFields {...props} onDone={() => setEditing(false)} />;
}

function ListItemFormFields(props: ListItemFormProps & { onDone: () => void }) {
  const router = useRouter();
  const { t, locale, currencySymbol } = useI18n();
  const { show } = useToast();
  const fieldId = useId();
  const [formMessage, setFormMessage] = useState<string | null>(null);
  // O Select do Radix não volta ao texto de "Selecione" quando o valor é limpo: remonta-o
  const [resetCount, setResetCount] = useState(0);
  const isEdit = props.mode === "edit";
  const isGoal = props.kind === "goal";
  // Em metas o seletor começa em "Sem categoria"
  const emptyValues = isGoal ? { ...EMPTY_VALUES, categoryId: NO_CATEGORY } : EMPTY_VALUES;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ListItemFormValues>({
    // O schema muda com o tipo; com `raw`, o formulário continua com o texto digitado
    resolver: zodResolver(createListItemSchema(locale, props.kind).omit({ kind: true, scope: true }), undefined, {
      raw: true,
    }) as unknown as Resolver<ListItemFormValues>,
    defaultValues: isEdit
      ? {
          name: props.item.name,
          amount: centsToInputString(props.item.amountCents, locale),
          categoryId: props.item.categoryId ?? (isGoal ? NO_CATEGORY : ""),
          url: props.item.url ?? "",
        }
      : emptyValues,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormMessage(null);
    let notFound = false;
    const input = { kind: props.kind, scope: props.scope, ...values, locale };
    const outcome = await runAction(
      () => (isEdit ? updateListItem({ ...input, id: props.item.id }) : createListItem(input)),
      {
        router,
        onValidationError: (fieldErrors) => applyFieldErrors(fieldErrors, setError),
        onSuccess: () => {
          show(t(isEdit ? "lists.toast.updated" : "lists.toast.created"));
          if (isEdit) props.onDone();
          else {
            reset(emptyValues);
            setResetCount((count) => count + 1);
          }
        },
        onErrorCode: (code) => {
          // Item excluído por outra pessoa (ou em outra aba): avisa e atualiza a lista
          if (code === "NOT_FOUND") {
            notFound = true;
            show(t(NOT_FOUND_MESSAGE));
            router.refresh();
          }
        },
      },
    );
    setFormMessage(notFound ? NOT_FOUND_MESSAGE : outcome.messageKey);
  });

  const nameId = `${fieldId}-name`;
  const amountId = `${fieldId}-amount`;
  const categoryId = `${fieldId}-category`;
  const urlId = `${fieldId}-url`;

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-3">
      {/* Nome, Valor e Categoria lado a lado; empilhados abaixo de `tablet` (feature 023, FR-011) */}
      <div className="grid items-start gap-3 tablet:grid-cols-[1fr_9rem_12rem]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={nameId}>{t("lists.form.common.name")}</Label>
          <Input
            id={nameId}
            placeholder={t(`lists.form.${props.kind}.namePlaceholder`)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${nameId}-error` : undefined}
            {...register("name")}
          />
          <FormFieldError id={`${nameId}-error`} message={errors.name?.message} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={amountId}>
            {t(isGoal ? "lists.form.goal.amount" : "lists.form.common.amount", {
              symbol: currencySymbol(),
            })}
          </Label>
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
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={categoryId}>
            {t(isGoal ? "lists.form.common.categoryOptional" : "lists.form.common.category")}
          </Label>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <CategorySelect
                key={resetCount}
                id={categoryId}
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                categories={props.categories}
                emptyOption={isGoal ? { value: NO_CATEGORY, label: t("categories.none") } : undefined}
                invalid={Boolean(errors.categoryId)}
                describedBy={errors.categoryId ? `${categoryId}-error` : undefined}
              />
            )}
          />
          <FormFieldError id={`${categoryId}-error`} message={errors.categoryId?.message} />
        </div>
      </div>
      {/* Link e botões na linha de baixo; metas não têm link */}
      <div className="flex flex-col gap-3 tablet:flex-row tablet:items-end">
        {!isGoal && (
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor={urlId}>{t("lists.form.common.url")}</Label>
            <Input
              id={urlId}
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder={t(`lists.form.${props.kind}.urlPlaceholder`)}
              aria-invalid={Boolean(errors.url)}
              aria-describedby={errors.url ? `${urlId}-error` : undefined}
              {...register("url")}
            />
            <FormFieldError id={`${urlId}-error`} message={errors.url?.message} />
          </div>
        )}
        <div className="flex gap-2">
          <Button type="submit" variant="section" disabled={isSubmitting}>
            {isSubmitting
              ? t("common.saving")
              : isEdit
                ? t("lists.form.common.save")
                : t(`lists.form.${props.kind}.add`)}
          </Button>
          {isEdit && (
            <Button type="button" variant="outline" onClick={props.onDone} disabled={isSubmitting}>
              {t("lists.form.common.cancel")}
            </Button>
          )}
        </div>
      </div>
      {formMessage && (
        <p role="alert" className="text-sm text-destructive">
          {t(formMessage)}
        </p>
      )}
    </form>
  );
}
