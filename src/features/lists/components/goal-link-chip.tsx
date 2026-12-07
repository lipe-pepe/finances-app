"use client";
// Client Component: o botão que desfaz o vínculo é interativo e usa os textos do contexto de idioma.

import { List, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";

/** Item da Lista de Metas ligado ao formulário de uma nova meta (feature 023). */
export type GoalLink = { id: string; name: string; totalCents: number };

/** Preenchimento pedido pelo seletor; o `token` permite escolher o mesmo item duas vezes seguidas. */
export type GoalPrefill = {
  token: number;
  name: string;
  categoryId: string | null;
  listItem: GoalLink;
};

/** Monta o preenchimento a partir do item escolhido no seletor. */
export function toGoalPrefill(
  item: { id: string; name: string; amountCents: number; categoryId: string | null },
  previous: GoalPrefill | undefined,
): GoalPrefill {
  return {
    token: (previous?.token ?? 0) + 1,
    name: item.name,
    categoryId: item.categoryId,
    listItem: { id: item.id, name: item.name, totalCents: item.amountCents },
  };
}

/** "Da Lista de Metas: <nome> ×": deixa o vínculo visível e removível. */
export function GoalLinkChip({ link, onRemove }: { link: GoalLink | null; onRemove: () => void }) {
  const { t } = useI18n();
  return (
    <div aria-live="polite">
      {link && (
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted pl-3 text-sm text-muted-foreground">
          <List aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 break-words">{t("lists.goalLink.label", { name: link.name })}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-label={t("lists.goalLink.remove", { name: link.name })}
            onClick={onRemove}
          >
            <X aria-hidden="true" />
          </Button>
        </span>
      )}
    </div>
  );
}
