"use client";
// Client Component: lista de um grupo (essenciais, livres ou metas) no formulário da etapa
// (useFieldArray do React Hook Form) e o formulário de adicionar; tudo muda só na tela.

import { cn } from "cn";
import { useFieldArray, useWatch, type Control } from "react-hook-form";
import { PlannedItemForm } from "@/features/couple-planning/components/planned-item-form";
import { PlannedItemList } from "@/features/couple-planning/components/planned-item-list";
import type { ItemCategoryMode } from "@/features/couple-planning/schemas";
import type { CategoryOption } from "@/features/planning/queries";
import { WishPicker } from "@/features/wishlist/components/wish-picker";
import type { WishItem } from "@/features/wishlist/queries";
import type { WishScope } from "@/features/wishlist/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { OTHER_CATEGORY_NAME } from "@/lib/category-style";
import { sumCents } from "@/lib/planning";

export type ExpensesStepItem = {
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
  /** Desejo de origem (feature 021): só nos gastos livres; null sem origem */
  wishId: string | null;
};

/** Desejos oferecidos no seletor do grupo (feature 021): individuais ou do casal. */
export type WishPickerSource = { scope: WishScope; wishes: WishItem[] };

export type ExpensesStepValues = {
  essentials: ExpensesStepItem[];
  free: ExpensesStepItem[];
  goals: ExpensesStepItem[];
};

export type GroupName = keyof ExpensesStepValues;

type PlannedGroupProps = {
  name: GroupName;
  control: Control<ExpensesStepValues>;
  title: string;
  /** Classe do ponto de cor do grupo (token do tema) */
  dotClass: string;
  nameLabel: string;
  categoryMode: ItemCategoryMode;
  categories: CategoryOption[];
  emptyMessage: string;
  totalLabel: string;
  onEditingChange: (editing: boolean) => void;
  /** Seletor "Adicionar da lista de desejos" (só no grupo de gastos livres, feature 021) */
  wishPicker?: WishPickerSource;
};

/** Um grupo do Momento Presente ou Futuro: título, formulário, lista com ícones e total. */
export function PlannedGroup({
  name,
  control,
  title,
  dotClass,
  nameLabel,
  categoryMode,
  categories,
  emptyMessage,
  totalLabel,
  onEditingChange,
  wishPicker,
}: PlannedGroupProps) {
  const { formatMoney } = useI18n();
  const { fields, append, update, remove } = useFieldArray({ control, name });
  const items = useWatch({ control, name });
  const totalCents = sumCents((items ?? []).map((item) => item.amountCents));

  return (
    <div className="flex flex-col gap-4">
      <h4 className="flex items-center gap-2 font-semibold">
        <span aria-hidden="true" className={cn("size-2.5 rounded-full", dotClass)} />
        {title}
      </h4>
      <PlannedItemForm
        nameLabel={nameLabel}
        categoryMode={categoryMode}
        categories={categories}
        onAdd={(item) =>
          append({
            name: item.name,
            amountCents: item.amountCents,
            categoryId: item.categoryId ?? null,
            categoryName: item.categoryName ?? null,
            wishId: null,
          })
        }
      />
      {wishPicker && (
        <WishPicker
          scope={wishPicker.scope}
          // Salvar a etapa recria todos os itens do mês, então o rascunho manda (contracts/ui.md):
          // o selo vindo do servidor não vale aqui, e o desejo acrescentado fica desabilitado até
          // sair da lista
          wishes={wishPicker.wishes.map((wish) => ({ ...wish, plannedThisMonth: false }))}
          draftWishIds={(items ?? []).map((item) => item.wishId).filter((id): id is string => Boolean(id))}
          onPick={(wish) => {
            // O gasto do desejo entra em "Outros", achada pelo nome na lista de categorias (R4)
            const other = categories.find((category) => category.name === OTHER_CATEGORY_NAME);
            append({
              name: wish.name,
              amountCents: wish.amountCents,
              categoryId: other?.id ?? null,
              categoryName: other?.name ?? null,
              wishId: wish.id,
            });
          }}
        />
      )}
      <PlannedItemList
        items={fields.map((field) => ({
          key: field.id,
          name: field.name,
          amountCents: field.amountCents,
          categoryName: field.categoryName,
        }))}
        emptyMessage={emptyMessage}
        showIcons
        onUpdate={(index, values) => update(index, { ...fields[index], ...values })}
        onRemove={(index) => remove(index)}
        onEditingChange={onEditingChange}
      />
      <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
        <span>{totalLabel}</span>
        <span className="tabular-nums">{formatMoney(totalCents)}</span>
      </div>
    </div>
  );
}
