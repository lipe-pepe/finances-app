import { ListSection } from "@/features/lists/components/list-section";
import type { ListItemsByKind } from "@/features/lists/queries";
import { LIST_KINDS, type ListScope } from "@/features/lists/schemas";
import type { CategoryOption } from "@/features/planning/queries";

type ListsPanelProps = { scope: ListScope; items: ListItemsByKind; categories: CategoryOption[] };

/** Painel de uma aba de Listas: Pendências, Desejos e Metas, nesta ordem (feature 023, FR-003). */
export function ListsPanel({ scope, items, categories }: ListsPanelProps) {
  return (
    <div className="flex flex-col gap-6">
      {LIST_KINDS.map((kind) => (
        <ListSection key={kind} kind={kind} scope={scope} items={items[kind]} categories={categories} />
      ))}
    </div>
  );
}
