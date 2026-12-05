"use client";
// Client Component: menu interativo (abrir, navegar pelo teclado e escolher) que dispara uma ação
// no clique: gravar o gasto (telas do mês) ou acrescentar ao rascunho (etapas).

import { CalendarCheck, ChevronDown, Gift } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { WishItem } from "@/features/wishlist/queries";
import type { WishScope } from "@/features/wishlist/schemas";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { WISHLIST_PATH } from "@/lib/app-routes";
import { VIEW_PARAM } from "@/lib/home-view";

type WishPickerProps = {
  scope: WishScope;
  wishes: WishItem[];
  /** Desejos já no rascunho da etapa: nas etapas é o rascunho que manda */
  draftWishIds?: string[];
  onPick: (wish: WishItem) => void;
  /** Gravando o desejo escolhido */
  pending?: boolean;
};

/**
 * "Adicionar da lista de desejos" (feature 021, research R10): um menu com nome e valor de cada
 * desejo. O desejo já no planejamento do mês, ou no rascunho, fica desabilitado e diz por quê
 * (FR-033, FR-034). Sem desejos, leva à Lista de Desejos da aba certa.
 */
export function WishPicker({ scope, wishes, draftWishIds = [], onPick, pending = false }: WishPickerProps) {
  const { t, formatMoney } = useI18n();
  const localizedPath = useLocalizedPath();
  const listHref = `${localizedPath(WISHLIST_PATH)}?${VIEW_PARAM}=${scope}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* Discreto, sem cara de botão, na linha do título "Gastos livres" (feature 022, FR-017 e FR-018) */}
        <button
          type="button"
          disabled={pending}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <Gift aria-hidden="true" className="size-4 shrink-0" />
          {t("wishlist.picker.trigger")}
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 w-auto min-w-(--radix-dropdown-menu-trigger-width) max-w-[calc(100vw-2rem)] overflow-y-auto">
        {wishes.length === 0 ? (
          <>
            <p className="px-2 py-2 text-sm text-muted-foreground">{t("wishlist.picker.empty")}</p>
            <DropdownMenuItem asChild className="min-h-11 font-medium">
              <Link href={listHref}>{t("wishlist.picker.goToList")}</Link>
            </DropdownMenuItem>
          </>
        ) : (
          wishes.map((wish) => {
            const planned = wish.plannedThisMonth || draftWishIds.includes(wish.id);
            return (
              <DropdownMenuItem
                key={wish.id}
                disabled={planned}
                onSelect={() => onPick(wish)}
                className="min-h-11 flex-wrap justify-between gap-x-4"
              >
                <span className="min-w-0 break-words">{wish.name}</span>
                <span className="font-medium tabular-nums">{formatMoney(wish.amountCents)}</span>
                {planned && (
                  <span className="flex w-full items-center gap-1 text-xs text-muted-foreground">
                    <CalendarCheck aria-hidden="true" className="size-3.5" />
                    {t("wishlist.plannedBadge")}
                  </span>
                )}
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
