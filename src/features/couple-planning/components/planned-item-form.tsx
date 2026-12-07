"use client";
// Client Component: formulário de adicionar um item com React Hook Form (validação em tempo real
// e estado dos campos); ao enviar só entrega o item à etapa, sem chamar o servidor.

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NO_CATEGORY_VALUE,
  itemFormSchema,
  type ItemCategoryMode,
} from "@/features/couple-planning/schemas";
import { GoalLinkChip, type GoalPrefill } from "@/features/lists/components/goal-link-chip";
import { useGoalPrefill } from "@/features/lists/components/use-goal-prefill";
import { CategorySelect } from "@/features/planning/components/category-select";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";

type FormValues = { name: string; amount: string; categoryId?: string };
type ParsedValues = { name: string; amount: number; categoryId?: string };

/** Item entregue à etapa: valor em centavos e, quando há categoria, o id e o nome dela. */
export type NewPlannedItem = {
  name: string;
  amountCents: number;
  categoryId?: string | null;
  categoryName?: string | null;
  /** Meta vinda da Lista de Metas (feature 023) */
  listItemId?: string;
  listItemTotalCents?: number;
};

type PlannedItemFormProps = {
  nameLabel: string;
  categoryMode?: ItemCategoryMode;
  categories?: CategoryOption[];
  onAdd: (item: NewPlannedItem) => void;
  /** Preenchimento vindo do seletor da Lista de Metas: nome e categoria, com o valor vazio */
  prefill?: GoalPrefill;
};

export function PlannedItemForm({
  nameLabel,
  categoryMode = "none",
  categories = [],
  onAdd,
  prefill,
}: PlannedItemFormProps) {
  const { t, locale, currencySymbol } = useI18n();
  const fieldId = useId();
  // O Select do Radix não volta ao texto de "Selecione" quando o valor é limpo: remonta-o
  const [resetCount, setResetCount] = useState(0);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<FormValues, unknown, ParsedValues>({
    resolver: zodResolver(itemFormSchema(locale, categoryMode)) as unknown as Resolver<
      FormValues,
      unknown,
      ParsedValues
    >,
    defaultValues: { name: "", amount: "", categoryId: "" },
  });

  const { link, clearLink } = useGoalPrefill(prefill, (value) => {
    reset({ name: value.name, amount: "", categoryId: value.categoryId ?? NO_CATEGORY_VALUE });
    // Um tique depois: o menu do seletor ainda está fechando e prenderia o foco
    setTimeout(() => setFocus("amount"));
  });

  const onSubmit = handleSubmit((values) => {
    const chosen = values.categoryId && values.categoryId !== NO_CATEGORY_VALUE ? values.categoryId : null;
    onAdd({
      name: values.name,
      amountCents: values.amount,
      ...(categoryMode === "none"
        ? {}
        : {
            categoryId: chosen,
            categoryName: categories.find((category) => category.id === chosen)?.name ?? null,
          }),
      ...(link ? { listItemId: link.id, listItemTotalCents: link.totalCents } : {}),
    });
    clearLink();
    reset({ name: "", amount: "", categoryId: "" });
    setResetCount((count) => count + 1);
  });

  const nameId = `${fieldId}-name`;
  const amountId = `${fieldId}-amount`;
  const categoryId = `${fieldId}-category`;
  const withCategory = categoryMode !== "none";

  return (
    // Não é <form> aninhado: a etapa já é um formulário; este envia por clique/Enter no campo
    <div
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          void onSubmit();
        }
      }}
      className="flex flex-col gap-3 tablet:flex-row tablet:flex-wrap tablet:items-start"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Label htmlFor={nameId}>{nameLabel}</Label>
        <Input
          id={nameId}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${nameId}-error` : undefined}
          {...register("name")}
        />
        <FormFieldError id={`${nameId}-error`} message={errors.name?.message} />
      </div>
      <div className="flex flex-col gap-1.5 tablet:w-36">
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
      {withCategory && (
        <div className="flex flex-col gap-1.5 tablet:w-48">
          <Label htmlFor={categoryId}>
            {categoryMode === "optional" ? t("couplePlanning.expenses.categoryOptional") : t("couplePlanning.expenses.category")}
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
                categories={categories}
                emptyOption={
                  categoryMode === "optional"
                    ? { value: NO_CATEGORY_VALUE, label: t("categories.none") }
                    : undefined
                }
                invalid={Boolean(errors.categoryId)}
                describedBy={errors.categoryId ? `${categoryId}-error` : undefined}
              />
            )}
          />
          <FormFieldError id={`${categoryId}-error`} message={errors.categoryId?.message} />
        </div>
      )}
      {/* Espaçador com a altura do rótulo: na tela larga, o botão fica alinhado em cima e embaixo
          com os campos, que têm a mesma altura (feature 022, FR-016) */}
      <div className="flex flex-col gap-1.5">
        <span aria-hidden="true" className="hidden text-sm leading-none tablet:block">
          &nbsp;
        </span>
        <Button type="button" variant="section" onClick={() => void onSubmit()}>
          <Plus aria-hidden="true" />
          {t("couplePlanning.actions.add")}
        </Button>
      </div>
      {prefill && (
        <div className="tablet:w-full">
          <GoalLinkChip link={link} onRemove={clearLink} />
        </div>
      )}
    </div>
  );
}
