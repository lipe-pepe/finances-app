"use client";
// Client Component: cada ação (adicionar, editar, apagar) é gravada na hora, com carregamento e
// erro; a lista vem do servidor e se atualiza quando a Server Action revalida a página.

import { cn } from "cn";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { PlannedItemForm, type NewPlannedItem } from "@/features/couple-planning/components/planned-item-form";
import { PlannedItemList } from "@/features/couple-planning/components/planned-item-list";
import type { ItemCategoryMode } from "@/features/couple-planning/schemas";
import { DeleteConfirmDialog } from "@/features/planning/components/delete-confirm-dialog";
import type { CategoryOption } from "@/features/planning/queries";
import { toGoalPrefill, type GoalPrefill } from "@/features/lists/components/goal-link-chip";
import { ListPicker } from "@/features/lists/components/list-picker";
import type { ListItem } from "@/features/lists/queries";
import type { ListScope } from "@/features/lists/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { runAction } from "@/lib/handle-action-result";
import { sumCents } from "@/lib/planning";

/** Item salvo de um grupo: o id do banco e o que a lista mostra. */
export type PlanGroupItem = {
  id: string;
  name: string;
  amountCents: number;
  categoryName: string | null;
  listItemTotalCents?: number | null;
};

type PlanItemsGroupProps = {
  title: string;
  /** Classe do ponto de cor do grupo (token do tema) */
  dotClass: string;
  nameLabel: string;
  categoryMode: ItemCategoryMode;
  categories: CategoryOption[];
  items: PlanGroupItem[];
  emptyMessage: string;
  totalLabel: string;
  /** Seletor de pendências ou desejos, na linha do título, à direita (feature 022, FR-017) */
  listPicker?: ReactNode;
  /** Lista de Metas (feature 023): escolher preenche o formulário, sem gravar */
  goalList?: { scope: ListScope; items: ListItem[] };
  /** Resumo logo abaixo do título (ex.: planejado × valor da parte no planejamento individual) */
  summary?: ReactNode;
  /** Conteúdo entre o formulário e a lista (ex.: a linha bloqueada "Gastos do Casal") */
  leading?: ReactNode;
  /** Total somado aos itens (ex.: a parte do casal no planejamento individual) */
  extraTotalCents?: number;
  onCreate: (item: NewPlannedItem) => Promise<ActionResult<unknown>>;
  onUpdate: (id: string, values: { name: string; amountCents: number }) => Promise<ActionResult<unknown>>;
  deleteAction: (id: string) => Promise<ActionResult>;
};

/**
 * Um grupo editável de itens planejados (features 015 e 022): título, formulário de adicionar,
 * lista com editar (nome e valor) e apagar (com confirmação) e o total. As gravações chegam por
 * props, para o mesmo grupo servir ao planejamento do casal e ao individual (FR-014 e FR-015).
 */
export function PlanItemsGroup({
  title,
  dotClass,
  nameLabel,
  categoryMode,
  categories,
  items,
  emptyMessage,
  totalLabel,
  listPicker,
  goalList,
  summary,
  leading,
  extraTotalCents = 0,
  onCreate,
  onUpdate,
  deleteAction,
}: PlanItemsGroupProps) {
  const router = useRouter();
  const { t, formatMoney } = useI18n();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<GoalPrefill | undefined>(undefined);

  /** Executa uma gravação, mostrando carregamento e o erro (a lista atualiza pela revalidação). */
  async function save(action: () => Promise<ActionResult<unknown>>) {
    setPending(true);
    setMessageKey(null);
    const outcome = await runAction(action, {
      router,
      onValidationError: () => setMessageKey("couplePlanning.errors.saveFailed"),
      // O item de origem sumiu ou já foi planejado por outra pessoa: atualiza a lista e o selo
      onErrorCode: (code) => {
        if (code === "LIST_ITEM_NOT_FOUND" || code === "LIST_ITEM_ALREADY_PLANNED") router.refresh();
      },
    });
    setPending(false);
    if (outcome.messageKey) setMessageKey(outcome.messageKey);
  }

  const totalCents = sumCents(items.map((item) => item.amountCents)) + extraTotalCents;

  return (
    <div className="flex flex-col gap-4" aria-busy={pending}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex min-w-0 items-center gap-2 font-semibold">
          <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", dotClass)} />
          {title}
        </h4>
        {listPicker}
        {goalList && (
          <ListPicker
            kind="goal"
            scope={goalList.scope}
            items={goalList.items}
            onPick={(item) => setPrefill((previous) => toGoalPrefill(item, previous))}
          />
        )}
      </div>
      {summary}
      <PlannedItemForm
        nameLabel={nameLabel}
        categoryMode={categoryMode}
        categories={categories}
        prefill={prefill}
        onAdd={(item) => void save(() => onCreate(item))}
      />
      {leading}
      <PlannedItemList
        items={items.map((item) => ({
          key: item.id,
          name: item.name,
          amountCents: item.amountCents,
          categoryName: item.categoryName,
          listItemTotalCents: item.listItemTotalCents,
        }))}
        // Com a linha do casal acima, a lista vazia não precisa da mensagem
        emptyMessage={leading ? "" : emptyMessage}
        showIcons
        onUpdate={(index, values) => void save(() => onUpdate(items[index].id, values))}
        renderRemove={(item) => <DeleteConfirmDialog itemName={item.name} action={() => deleteAction(item.key)} />}
      />
      {messageKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(messageKey)}
        </p>
      )}
      <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
        <span>{totalLabel}</span>
        <span className="tabular-nums">{formatMoney(totalCents)}</span>
      </div>
    </div>
  );
}
