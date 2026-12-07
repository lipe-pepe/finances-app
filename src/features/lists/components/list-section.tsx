import { Card } from "@/components/ui/card";
import { ListItemForm } from "@/features/lists/components/list-item-form";
import { ListItemList } from "@/features/lists/components/list-item-list";
import type { ListItem } from "@/features/lists/queries";
import type { ListKind, ListScope } from "@/features/lists/schemas";
import type { CategoryOption } from "@/features/planning/queries";
import { getI18n } from "@/i18n/dictionaries";

type ListSectionProps = {
  kind: ListKind;
  scope: ListScope;
  items: ListItem[];
  categories: CategoryOption[];
};

/**
 * Uma lista da página (feature 023, FR-003): título, descrição, formulário e itens. O `id` é o tipo,
 * para o link "Ir para Listas" dos seletores.
 */
export async function ListSection({ kind, scope, items, categories }: ListSectionProps) {
  const { t } = await getI18n();
  // Cada aba renderiza um painel por vez, então o id por tipo é único na tela
  const titleId = `${kind}-title`;
  return (
    <Card id={kind} aria-labelledby={titleId} role="region" className="flex flex-col gap-6 p-4 tablet:p-6">
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="text-xl font-bold tracking-tight">
          {t(`lists.sections.${kind}.title`)}
        </h2>
        <p className="text-sm text-muted-foreground">{t(`lists.sections.${kind}.description`)}</p>
      </div>
      <ListItemForm mode="create" kind={kind} scope={scope} categories={categories} />
      <ListItemList kind={kind} scope={scope} items={items} categories={categories} />
    </Card>
  );
}
