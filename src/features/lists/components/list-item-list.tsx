import { CalendarCheck, ExternalLink } from "lucide-react";
import { CategoryIconTooltip } from "@/components/category-icon-tooltip";
import { DeleteConfirmDialog } from "@/features/planning/components/delete-confirm-dialog";
import type { CategoryOption } from "@/features/planning/queries";
import { deleteListItem } from "@/features/lists/actions";
import { ListItemForm } from "@/features/lists/components/list-item-form";
import type { ListItem } from "@/features/lists/queries";
import type { ListKind, ListScope } from "@/features/lists/schemas";
import { getI18n } from "@/i18n/dictionaries";

type ListItemListProps = {
  kind: ListKind;
  scope: ListScope;
  items: ListItem[];
  /** Opções do campo de categoria na edição (feature 022) */
  categories: CategoryOption[];
};

/**
 * Itens de uma lista (features 021 e 023), renderizada no servidor, do mais recente ao mais antigo.
 * Com link, o nome abre o endereço numa nova aba (metas não têm link). O selo "No planejamento deste
 * mês" tem texto e ícone, nunca só cor. Cada item começa com o ícone da categoria.
 */
export async function ListItemList({ kind, scope, items, categories }: ListItemListProps) {
  const { t, formatMoney } = await getI18n();
  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{t(`lists.sections.${kind}.empty.${scope}`)}</p>
    );
  }

  return (
    <ul aria-label={t(`lists.listLabel.${kind}`)} className="divide-y border-b">
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3">
          <CategoryIconTooltip categoryName={item.categoryName} />
          <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1">
            {item.url && kind !== "goal" ? (
              // Sem sublinhado: o ícone de link indica o endereço (feature 022, FR-026)
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold break-words text-foreground hover:text-primary-ink focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="min-w-0 break-words">{item.name}</span>
                <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
                <span className="sr-only">{t("lists.opensInNewTab")}</span>
              </a>
            ) : (
              <span className="font-semibold break-words">{item.name}</span>
            )}
            {item.plannedThisMonth && (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                <CalendarCheck aria-hidden="true" className="size-3.5 shrink-0" />
                {t("lists.plannedBadge")}
              </span>
            )}
          </div>
          <span className="font-semibold tabular-nums">{formatMoney(item.amountCents)}</span>
          <div className="flex flex-wrap items-center justify-end gap-1 has-[form]:w-full">
            <ListItemForm
              mode="edit"
              kind={kind}
              scope={scope}
              item={item}
              categories={categories}
            />
            <DeleteConfirmDialog
              itemName={item.name}
              action={deleteListItem.bind(null, { scope, id: item.id })}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
