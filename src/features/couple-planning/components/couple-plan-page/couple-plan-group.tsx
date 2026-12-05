"use client";
// Client Component: cada ação (adicionar, editar, apagar) é gravada na hora, com carregamento e
// erro; a lista vem do servidor e se atualiza quando a Server Action revalida a página.

import { cn } from "cn";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import {
  createCouplePlannedItem,
  deleteCouplePlannedItem,
  updateCouplePlannedItem,
} from "@/features/couple-planning/actions";
import { PlannedItemForm } from "@/features/couple-planning/components/planned-item-form";
import { PlannedItemList } from "@/features/couple-planning/components/planned-item-list";
import type { CouplePlanPageItem } from "@/features/couple-planning/queries";
import type { CouplePlannedGroup, ItemCategoryMode } from "@/features/couple-planning/schemas";
import { DeleteConfirmDialog } from "@/features/planning/components/delete-confirm-dialog";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { runAction } from "@/lib/handle-action-result";
import { sumCents } from "@/lib/planning";

type CouplePlanGroupProps = {
  month: string;
  group: CouplePlannedGroup;
  title: string;
  /** Classe do ponto de cor do grupo (token do tema) */
  dotClass: string;
  nameLabel: string;
  categoryMode: ItemCategoryMode;
  categories: CategoryOption[];
  items: CouplePlanPageItem[];
  emptyMessage: string;
  totalLabel: string;
  /** Seletor "Adicionar da lista de desejos" (só no grupo de gastos livres, feature 021) */
  wishPicker?: ReactNode;
};

/**
 * Um grupo da página livre do casal (feature 015, FR-015c a FR-015e): formulário de adicionar, lista
 * com editar (nome e valor) e apagar (com confirmação) e o total. Cada ação vai direto ao servidor.
 */
export function CouplePlanGroup({
  month,
  group,
  title,
  dotClass,
  nameLabel,
  categoryMode,
  categories,
  items,
  emptyMessage,
  totalLabel,
  wishPicker,
}: CouplePlanGroupProps) {
  const router = useRouter();
  const { t, formatMoney } = useI18n();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);

  /** Executa uma gravação, mostrando carregamento e o erro (a lista atualiza pela revalidação). */
  async function save(action: () => Promise<ActionResult<unknown>>) {
    setPending(true);
    setMessageKey(null);
    const outcome = await runAction(action, {
      router,
      onValidationError: () => setMessageKey("couplePlanning.errors.saveFailed"),
    });
    setPending(false);
    if (outcome.messageKey) setMessageKey(outcome.messageKey);
  }

  const totalCents = sumCents(items.map((item) => item.amountCents));

  return (
    <div className="flex flex-col gap-4" aria-busy={pending}>
      <h4 className="flex items-center gap-2 font-semibold">
        <span aria-hidden="true" className={cn("size-2.5 rounded-full", dotClass)} />
        {title}
      </h4>
      <PlannedItemForm
        nameLabel={nameLabel}
        categoryMode={categoryMode}
        categories={categories}
        onAdd={(item) =>
          void save(() =>
            createCouplePlannedItem({
              month,
              group,
              name: item.name,
              amountCents: item.amountCents,
              categoryId: item.categoryId ?? null,
            }),
          )
        }
      />
      {wishPicker}
      <PlannedItemList
        items={items.map((item) => ({
          key: item.id,
          name: item.name,
          amountCents: item.amountCents,
          categoryName: item.categoryName,
        }))}
        emptyMessage={emptyMessage}
        showIcons
        onUpdate={(index, values) =>
          void save(() =>
            updateCouplePlannedItem({
              month,
              group,
              id: items[index].id,
              name: values.name,
              amountCents: values.amountCents,
            }),
          )
        }
        renderRemove={(item) => (
          <DeleteConfirmDialog
            itemName={item.name}
            action={() => deleteCouplePlannedItem({ month, group, id: item.key })}
          />
        )}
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
