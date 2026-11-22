"use client";
// Client Component: diálogo de confirmação interativo (abrir, cancelar, confirmar e mostrar
// erro), que depende de estado e eventos no navegador.

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import type { ActionError, ActionResult } from "@/lib/action-result";
import { runAction } from "@/lib/handle-action-result";

type DeleteConfirmDialogProps = {
  itemName: string;
  /** Server Action já vinculada ao id do item (ex.: deleteIncome.bind(null, id)) */
  action: () => Promise<ActionResult>;
  /** Chamado com o código de erro da action (ex.: atualizar a lista em NOT_FOUND) */
  onErrorCode?: (code: ActionError["code"]) => void;
};

export function DeleteConfirmDialog({ itemName, action, onErrorCode }: DeleteConfirmDialogProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleConfirm() {
    setPending(true);
    setMessage(null);
    const outcome = await runAction(action, { router, onErrorCode });
    setPending(false);
    if (outcome.ok) {
      setOpen(false);
    } else {
      setMessage(outcome.messageKey);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setMessage(null);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={t("common.deleteLabel", { name: itemName })}>
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("common.deleteTitle", { name: itemName })}</AlertDialogTitle>
          <AlertDialogDescription>{t("common.deleteDescription")}</AlertDialogDescription>
        </AlertDialogHeader>
        {message && (
          <p role="alert" className="text-sm text-destructive">
            {t(message)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("common.cancel")}</AlertDialogCancel>
          {/* Botão comum (não AlertDialogAction) para manter o diálogo aberto até concluir */}
          <Button variant="destructive" onClick={handleConfirm} disabled={pending}>
            {pending ? t("common.deleting") : t("common.delete")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
