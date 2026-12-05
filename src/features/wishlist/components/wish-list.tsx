import { CalendarCheck, ExternalLink } from "lucide-react";
import { CategoryIconTooltip } from "@/components/category-icon-tooltip";
import { DeleteConfirmDialog } from "@/features/planning/components/delete-confirm-dialog";
import type { CategoryOption } from "@/features/planning/queries";
import { deleteWish } from "@/features/wishlist/actions";
import { WishForm } from "@/features/wishlist/components/wish-form";
import type { WishItem } from "@/features/wishlist/queries";
import type { WishScope } from "@/features/wishlist/schemas";
import { getI18n } from "@/i18n/dictionaries";

type WishListProps = {
  scope: WishScope;
  wishes: WishItem[];
  /** Opções do campo de categoria na edição (feature 022) */
  categories: CategoryOption[];
};

/**
 * Lista de desejos de uma aba (feature 021), renderizada no servidor, do mais recente ao mais
 * antigo. Com link, o nome abre o endereço numa nova aba, sem mostrar o endereço (FR-009, FR-010).
 * O selo "No planejamento deste mês" tem texto e ícone, nunca só cor (FR-033). Cada item começa com
 * o ícone da categoria, com o nome no tooltip (feature 022, FR-023).
 */
export async function WishList({ scope, wishes, categories }: WishListProps) {
  const { t, formatMoney } = await getI18n();
  if (wishes.length === 0) {
    return <p className="text-sm text-muted-foreground">{t(`wishlist.empty.${scope}`)}</p>;
  }

  return (
    <ul aria-label={t("wishlist.listLabel")} className="divide-y border-b">
      {wishes.map((wish) => (
        <li key={wish.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3">
          <CategoryIconTooltip categoryName={wish.categoryName} />
          <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1">
            {wish.url ? (
              // Sem sublinhado: o ícone de link indica o endereço (feature 022, FR-026)
              <a
                href={wish.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold break-words text-foreground hover:text-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="min-w-0 break-words">{wish.name}</span>
                <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
                <span className="sr-only">{t("wishlist.opensInNewTab")}</span>
              </a>
            ) : (
              <span className="font-semibold break-words">{wish.name}</span>
            )}
            {wish.plannedThisMonth && (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                <CalendarCheck aria-hidden="true" className="size-3.5 shrink-0" />
                {t("wishlist.plannedBadge")}
              </span>
            )}
          </div>
          <span className="font-semibold tabular-nums">{formatMoney(wish.amountCents)}</span>
          <div className="flex flex-wrap items-center justify-end gap-1 has-[form]:w-full">
            <WishForm mode="edit" scope={scope} wish={wish} categories={categories} />
            <DeleteConfirmDialog
              itemName={wish.name}
              action={deleteWish.bind(null, { scope, id: wish.id })}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
