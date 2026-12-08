"use client";
// Client Component: liga as Server Actions do casal ao grupo editável, que grava na hora com
// carregamento e erro (PlanItemsGroup).

import type { ReactNode } from "react";
import {
  createCouplePlannedItem,
  deleteCouplePlannedItem,
  updateCouplePlannedItem,
} from "@/features/couple-planning/actions";
import { PlanItemsGroup } from "@/features/couple-planning/components/plan-items-group";
import type { CouplePlanPageItem } from "@/features/couple-planning/queries";
import type { CouplePlannedGroup, ItemCategoryMode } from "@/features/couple-planning/schemas";
import type { ListItem } from "@/features/lists/queries";
import type { CategoryOption } from "@/features/planning/queries";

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
  /** Seletor de pendências (essenciais) ou de desejos (livres) */
  listPicker?: ReactNode;
  /** Lista de Metas do casal (só no grupo de metas, feature 023) */
  goalList?: { scope: "couple"; items: ListItem[] };
};

/**
 * Um grupo da aba Casal do Planejamento (feature 015, FR-015c a FR-015e): o grupo editável comum
 * (feature 022) com as actions do casal. Cada ação vai direto ao servidor.
 */
export function CouplePlanGroup({ month, group, items, ...groupProps }: CouplePlanGroupProps) {
  return (
    <PlanItemsGroup
      {...groupProps}
      items={items}
      onCreate={(item) =>
        createCouplePlannedItem({
          month,
          group,
          name: item.name,
          amountCents: item.amountCents,
          categoryId: item.categoryId ?? null,
          ...(item.listItemId ? { listItemId: item.listItemId } : {}),
        })
      }
      onUpdate={(id, values) =>
        updateCouplePlannedItem({ month, group, id, name: values.name, amountCents: values.amountCents })
      }
      deleteAction={(id) => deleteCouplePlannedItem({ month, group, id })}
    />
  );
}
