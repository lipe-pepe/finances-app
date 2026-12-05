"use client";
// Client Component: formulário com React Hook Form (estado, validação em tempo real e envio), aviso
// rápido (toast) e alternância do modo de edição na própria linha.

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption } from "@/features/planning/queries";
import { createWish, updateWish } from "@/features/wishlist/actions";
import type { WishItem } from "@/features/wishlist/queries";
import { createWishSchema, type WishScope } from "@/features/wishlist/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { applyFieldErrors, runAction } from "@/lib/handle-action-result";
import { centsToInputString } from "@/lib/money";

type WishFormProps = {
  scope: WishScope;
  /** Opções do campo de categoria, obrigatório (feature 022, FR-022) */
  categories: CategoryOption[];
} & (
  | { mode: "create" }
  /** Editar: abre na própria linha */
  | { mode: "edit"; wish: WishItem }
);

/** Campos digitados (o escopo vem da aba). */
type WishFormValues = { name: string; amount: string; categoryId: string; url?: string };

const EMPTY_VALUES: WishFormValues = { name: "", amount: "", categoryId: "", url: "" };
const NOT_FOUND_MESSAGE = "wishlist.errors.notFound";

export function WishForm(props: WishFormProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  if (props.mode === "edit" && !editing) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("common.editLabel", { name: props.wish.name })}
        onClick={() => setEditing(true)}
      >
        <Pencil />
      </Button>
    );
  }

  return <WishFormFields {...props} onDone={() => setEditing(false)} />;
}

function WishFormFields(props: WishFormProps & { onDone: () => void }) {
  const router = useRouter();
  const { t, locale, currencySymbol } = useI18n();
  const { show } = useToast();
  const fieldId = useId();
  const [formMessage, setFormMessage] = useState<string | null>(null);
  // O Select do Radix não volta ao texto de "Selecione" quando o valor é limpo: remonta-o
  const [resetCount, setResetCount] = useState(0);
  const isEdit = props.mode === "edit";

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<WishFormValues>({
    resolver: zodResolver(createWishSchema(locale).omit({ scope: true }), undefined, { raw: true }),
    defaultValues: isEdit
      ? {
          name: props.wish.name,
          amount: centsToInputString(props.wish.amountCents, locale),
          categoryId: props.wish.categoryId,
          url: props.wish.url ?? "",
        }
      : EMPTY_VALUES,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormMessage(null);
    let notFound = false;
    const input = { scope: props.scope, ...values, locale };
    const outcome = await runAction(
      () => (isEdit ? updateWish({ ...input, id: props.wish.id }) : createWish(input)),
      {
        router,
        onValidationError: (fieldErrors) => applyFieldErrors(fieldErrors, setError),
        onSuccess: () => {
          show(t(isEdit ? "wishlist.toast.updated" : "wishlist.toast.created"));
          if (isEdit) props.onDone();
          else {
            reset(EMPTY_VALUES);
            setResetCount((count) => count + 1);
          }
        },
        onErrorCode: (code) => {
          // Desejo excluído por outra pessoa (ou em outra aba): avisa e atualiza a lista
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
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={nameId}>{t("wishlist.form.name")}</Label>
          <Input
            id={nameId}
            placeholder={t("wishlist.form.namePlaceholder")}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${nameId}-error` : undefined}
            {...register("name")}
          />
          <FormFieldError id={`${nameId}-error`} message={errors.name?.message} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={amountId}>{t("wishlist.form.amount", { symbol: currencySymbol() })}</Label>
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
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={categoryId}>{t("wishlist.form.category")}</Label>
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
              invalid={Boolean(errors.categoryId)}
              describedBy={errors.categoryId ? `${categoryId}-error` : undefined}
            />
          )}
        />
        <FormFieldError id={`${categoryId}-error`} message={errors.categoryId?.message} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={urlId}>{t("wishlist.form.url")}</Label>
        <Input
          id={urlId}
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder={t("wishlist.form.urlPlaceholder")}
          aria-invalid={Boolean(errors.url)}
          aria-describedby={errors.url ? `${urlId}-error` : undefined}
          {...register("url")}
        />
        <FormFieldError id={`${urlId}-error`} message={errors.url?.message} />
      </div>
      {formMessage && (
        <p role="alert" className="text-sm text-destructive">
          {t(formMessage)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="section" disabled={isSubmitting}>
          {isSubmitting ? t("common.saving") : isEdit ? t("wishlist.form.save") : t("wishlist.form.add")}
        </Button>
        {isEdit && (
          <Button type="button" variant="outline" onClick={props.onDone} disabled={isSubmitting}>
            {t("wishlist.form.cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}
