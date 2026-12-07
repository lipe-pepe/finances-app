"use client";
// Client Component: chama a Server Action no clique do seletor e mostra o aviso (toast) e os erros.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { addListItemToPlanning } from "@/features/lists/actions";
import { ListPicker } from "@/features/lists/components/list-picker";
import type { ListItem } from "@/features/lists/queries";
import type { ListScope } from "@/features/lists/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { translateMessage } from "@/i18n/messages";
import { runAction } from "@/lib/handle-action-result";

type PlanningListPickerProps = {
  /** Metas não passam por aqui: elas preenchem o formulário */
  kind: "pending" | "wish";
  scope: ListScope;
  /** Mês que a tela mostra ("YYYY-MM-01"); a action recusa se o mês virou */
  month: string;
  items: ListItem[];
};

/**
 * Seletor das telas do mês (`/planning` e `/planning/couple`): escolher grava na hora o gasto, com a
 * categoria do item (pendência → essencial, desejo → livre). A lista e o selo chegam atualizados
 * pela revalidação.
 */
export function PlanningListPicker({ kind, scope, month, items }: PlanningListPickerProps) {
  const router = useRouter();
  const i18n = useI18n();
  const { show } = useToast();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);

  async function handlePick(item: ListItem) {
    setPending(true);
    setMessageKey(null);
    let fieldMessage: string | null = null;
    const outcome = await runAction(() => addListItemToPlanning({ scope, listItemId: item.id, month }), {
      router,
      onSuccess: () => show(i18n.t(`lists.toast.addedToPlanning.${kind}`)),
      // Um erro de campo (ex.: categoria inexistente) aparece abaixo do seletor
      onValidationError: (fieldErrors) => {
        fieldMessage = Object.values(fieldErrors)[0]?.[0] ?? null;
      },
      onErrorCode: (code) => {
        // O item sumiu ou já foi planejado por outra pessoa: atualiza a lista e o selo
        if (code === "LIST_ITEM_NOT_FOUND" || code === "LIST_ITEM_ALREADY_PLANNED") router.refresh();
      },
    });
    setPending(false);
    setMessageKey(fieldMessage ?? outcome.messageKey);
  }

  return (
    // Fica à direita do título do grupo; o erro aparece logo abaixo do gatilho
    <div className="flex flex-col items-end gap-1">
      <ListPicker kind={kind} scope={scope} items={items} onPick={handlePick} pending={pending} />
      {messageKey && (
        <p role="alert" className="text-right text-sm text-destructive">
          {translateMessage(i18n, messageKey)}
        </p>
      )}
    </div>
  );
}
