"use client";
// Client Component: menu interativo (abrir, navegar pelo teclado e escolher) que dispara uma ação
// no clique: gravar o gasto (telas do mês) ou acrescentar ao rascunho (etapas).

import { CalendarCheck, ChevronDown, List } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ListItem } from "@/features/lists/queries";
import type { ListKind, ListScope } from "@/features/lists/schemas";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { LISTS_PATH } from "@/lib/app-routes";
import { VIEW_PARAM } from "@/lib/home-view";

type ListPickerProps = {
  kind: ListKind;
  scope: ListScope;
  items: ListItem[];
  /** Itens já no rascunho da etapa: nas etapas é o rascunho que manda */
  draftIds?: string[];
  onPick: (item: ListItem) => void;
  /** Gravando o item escolhido */
  pending?: boolean;
};

/**
 * "Adicionar da lista de …" (features 021 e 023): um menu com nome e valor de cada item. O item já
 * no planejamento do mês, ou no rascunho, fica desabilitado e diz por quê. Sem itens, leva à seção
 * certa da página Listas. Quem usa decide o que acontece ao escolher.
 */
export function ListPicker({ kind, scope, items, draftIds = [], onPick, pending = false }: ListPickerProps) {
  const { t, formatMoney } = useI18n();
  const localizedPath = useLocalizedPath();
  // Nas metas o foco vai para o valor do formulário, não volta para o gatilho
  const keepFocusAway = useRef(false);
  const listHref = `${localizedPath(LISTS_PATH)}?${VIEW_PARAM}=${scope}#${kind}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* Discreto, sem cara de botão, na linha do título do grupo (feature 022, FR-017 e FR-018) */}
        <button
          type="button"
          disabled={pending}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <List aria-hidden="true" className="size-4 shrink-0" />
          {t(`lists.picker.trigger.${kind}`)}
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          if (keepFocusAway.current) event.preventDefault();
          keepFocusAway.current = false;
        }}
        className="max-h-80 w-auto min-w-(--radix-dropdown-menu-trigger-width) max-w-[calc(100vw-2rem)] overflow-y-auto">
        {items.length === 0 ? (
          <>
            <p className="px-2 py-2 text-sm text-muted-foreground">{t(`lists.picker.empty.${kind}`)}</p>
            <DropdownMenuItem asChild className="min-h-11 font-medium">
              <Link href={listHref}>{t("lists.picker.goToList")}</Link>
            </DropdownMenuItem>
          </>
        ) : (
          items.map((item) => {
            const planned = item.plannedThisMonth || draftIds.includes(item.id);
            return (
              <DropdownMenuItem
                key={item.id}
                disabled={planned}
                onSelect={() => {
                  keepFocusAway.current = kind === "goal";
                  onPick(item);
                }}
                className="min-h-11 flex-wrap justify-between gap-x-4"
              >
                <span className="min-w-0 break-words">{item.name}</span>
                <span className="font-medium tabular-nums">
                  {kind === "goal" && (
                    <span className="mr-1 font-normal text-muted-foreground">
                      {t("lists.picker.totalAmount")}
                    </span>
                  )}
                  {formatMoney(item.amountCents)}
                </span>
                {planned && (
                  <span className="flex w-full items-center gap-1 text-xs text-muted-foreground">
                    <CalendarCheck aria-hidden="true" className="size-3.5" />
                    {t("lists.plannedBadge")}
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
