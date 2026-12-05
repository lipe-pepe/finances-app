"use client";
// Client Component: chama a Server Action no clique do seletor e mostra o aviso (toast) e os erros.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { addWishToPlanning } from "@/features/wishlist/actions";
import { WishPicker } from "@/features/wishlist/components/wish-picker";
import type { WishItem } from "@/features/wishlist/queries";
import type { WishScope } from "@/features/wishlist/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { translateMessage } from "@/i18n/messages";
import { runAction } from "@/lib/handle-action-result";

type PlanningWishPickerProps = {
  scope: WishScope;
  /** Mês que a tela mostra ("YYYY-MM-01"); a action recusa se o mês virou */
  month: string;
  wishes: WishItem[];
};

/**
 * Seletor das telas do mês (`/planning` e `/planning/couple`): escolher um desejo grava na hora um
 * gasto livre com a categoria do desejo (feature 022, FR-024). A lista e o selo chegam atualizados pela revalidação.
 */
export function PlanningWishPicker({ scope, month, wishes }: PlanningWishPickerProps) {
  const router = useRouter();
  const i18n = useI18n();
  const { show } = useToast();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);

  async function handlePick(wish: WishItem) {
    setPending(true);
    setMessageKey(null);
    let fieldMessage: string | null = null;
    const outcome = await runAction(() => addWishToPlanning({ scope, wishId: wish.id, month }), {
      router,
      onSuccess: () => show(i18n.t("wishlist.toast.addedToPlanning")),
      // Um erro de campo (ex.: categoria inexistente) aparece abaixo do seletor
      onValidationError: (fieldErrors) => {
        fieldMessage = Object.values(fieldErrors)[0]?.[0] ?? null;
      },
      onErrorCode: (code) => {
        // O desejo sumiu ou já foi planejado por outra pessoa: atualiza a lista e o selo
        if (code === "NOT_FOUND" || code === "WISH_ALREADY_PLANNED") router.refresh();
      },
    });
    setPending(false);
    setMessageKey(fieldMessage ?? outcome.messageKey);
  }

  return (
    // Fica à direita do título do grupo; o erro aparece logo abaixo do gatilho
    <div className="flex flex-col items-end gap-1">
      <WishPicker scope={scope} wishes={wishes} onPick={handlePick} pending={pending} />
      {messageKey && (
        <p role="alert" className="text-right text-sm text-destructive">
          {translateMessage(i18n, messageKey)}
        </p>
      )}
    </div>
  );
}
