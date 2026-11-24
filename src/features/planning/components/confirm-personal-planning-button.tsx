"use client";
// Client Component: o clique, o estado de carregamento e a mensagem de erro dependem do navegador.

import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmPersonalPlanning } from "@/features/personal-planning/actions";
import { useI18n } from "@/i18n/i18n-provider";
import { runAction } from "@/lib/handle-action-result";

/**
 * "Confirmar planejamento individual" (feature 015, FR-004a): marca o mês atual como planejado sem
 * passar pelo fluxo. Depois de confirmar, a página recarrega e o aviso de mês sem planejamento some.
 */
export function ConfirmPersonalPlanningButton({ month }: { month: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [messageKey, setMessageKey] = useState<string | null>(null);

  async function confirm() {
    if (pending) return;
    setPending(true);
    setMessageKey(null);
    const outcome = await runAction(() => confirmPersonalPlanning({ month }), {
      router,
      onSuccess: () => router.refresh(),
    });
    // Em caso de sucesso a página recarrega sem o botão; só o erro volta a liberar o toque
    if (outcome.ok) return;
    setPending(false);
    setMessageKey(outcome.messageKey);
  }

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" onClick={() => void confirm()} disabled={pending} aria-busy={pending} className="min-h-11">
        <CircleCheck aria-hidden="true" />
        {pending ? t("planning.confirmIndividualPending") : t("planning.confirmIndividual")}
      </Button>
      {messageKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(messageKey)}
        </p>
      )}
    </div>
  );
}
