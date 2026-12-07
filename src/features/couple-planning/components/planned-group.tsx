"use client";
// Client Component: lista de um grupo (essenciais, livres ou metas) no formulário da etapa
// (useFieldArray do React Hook Form) e o formulário de adicionar; tudo muda só na tela.

import { cn } from "cn";
import { useState } from "react";
import { useFieldArray, useWatch, type Control } from "react-hook-form";
import { PlannedItemForm } from "@/features/couple-planning/components/planned-item-form";
import { PlannedItemList } from "@/features/couple-planning/components/planned-item-list";
import type { ItemCategoryMode } from "@/features/couple-planning/schemas";
import type { CategoryOption } from "@/features/planning/queries";
import { toGoalPrefill, type GoalPrefill } from "@/features/lists/components/goal-link-chip";
import { ListPicker } from "@/features/lists/components/list-picker";
import type { ListItem } from "@/features/lists/queries";
import type { ListKind, ListScope } from "@/features/lists/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { sumCents } from "@/lib/planning";

export type ExpensesStepItem = {
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
  /** Item de origem das listas (features 021 e 023); null sem origem */
  listItemId: string | null;
  /** Só nas metas: o "Total" gravado (research R5) */
  listItemTotalCents: number | null;
};

/** Itens oferecidos no seletor do grupo: de uma lista, individual ou do casal. */
export type ListPickerSource = { kind: ListKind; scope: ListScope; items: ListItem[] };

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
  /** Seletor da lista do grupo; nas metas a escolha só preenche o formulário */
  listPicker?: ListPickerSource;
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
  listPicker,
}: PlannedGroupProps) {
  const { formatMoney } = useI18n();
  const { fields, append, update, remove } = useFieldArray({ control, name });
  const items = useWatch({ control, name });
  const [prefill, setPrefill] = useState<GoalPrefill | undefined>(undefined);
  const totalCents = sumCents((items ?? []).map((item) => item.amountCents));

  return (
    <div className="flex flex-col gap-4">
      {/* O seletor da lista fica na linha do título, à direita (feature 022, FR-017) */}
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex min-w-0 items-center gap-2 font-semibold">
          <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", dotClass)} />
          {title}
        </h4>
        {listPicker && (
          <ListPicker
            kind={listPicker.kind}
            scope={listPicker.scope}
            // Salvar a etapa recria todos os itens do mês, então o rascunho manda (contracts/ui.md):
            // o selo vindo do servidor não vale aqui, e o item acrescentado fica desabilitado até
            // sair da lista
            items={listPicker.items.map((item) => ({ ...item, plannedThisMonth: false }))}
            draftIds={(items ?? []).map((item) => item.listItemId).filter((id): id is string => Boolean(id))}
            onPick={(item) => {
              if (listPicker.kind === "goal") {
                setPrefill((previous) => toGoalPrefill(item, previous));
                return;
              }
              // O gasto herda a categoria do item
              append({
                name: item.name,
                amountCents: item.amountCents,
                categoryId: item.categoryId,
                categoryName: item.categoryName,
                listItemId: item.id,
                listItemTotalCents: null,
              });
            }}
          />
        )}
      </div>
      <PlannedItemForm
        nameLabel={nameLabel}
        categoryMode={categoryMode}
        categories={categories}
        prefill={prefill}
        onAdd={(item) =>
          append({
            name: item.name,
            amountCents: item.amountCents,
            categoryId: item.categoryId ?? null,
            categoryName: item.categoryName ?? null,
            listItemId: item.listItemId ?? null,
            listItemTotalCents: item.listItemTotalCents ?? null,
          })
        }
      />
      <PlannedItemList
        items={fields.map((field) => ({
          key: field.id,
          name: field.name,
          amountCents: field.amountCents,
          categoryName: field.categoryName,
          listItemTotalCents: field.listItemTotalCents,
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
