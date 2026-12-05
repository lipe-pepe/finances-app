"use client";
// Client Component: abre o alerta de confirmação, chama a Server Action, mostra o aviso (toast) e
// atualiza a página no navegador.

import { UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { dissolveCouple } from "@/features/couple-settings/actions";
import { useI18n } from "@/i18n/i18n-provider";

type DissolveCoupleButtonProps = {
  /** Primeiro nome do parceiro, citado no alerta */
  partnerFirstName: string;
};

/**
 * "Desfazer parceria" (feature 020, FR-011 a FR-013; contracts/ui.md): ação destrutiva, em
 * vermelho de alerta, com texto e ícone. Pede confirmação; o foco começa em Cancelar.
 */
export function DissolveCoupleButton({ partnerFirstName }: DissolveCoupleButtonProps) {
  const { t } = useI18n();
  const { show } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      const result = await dissolveCouple();
      setOpen(false);
      if (!result.ok) {
        show(t("coupleSettings.dissolve.failed"));
        return;
      }
      show(t("coupleSettings.dissolve.success"));
      router.refresh();
    } catch {
      setOpen(false);
      show(t("coupleSettings.dissolve.failed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" className="min-h-11 self-start">
          <UserX aria-hidden="true" />
          {t("coupleSettings.dissolve.button")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("coupleSettings.dissolve.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("coupleSettings.dissolve.description", { name: partnerFirstName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("coupleSettings.dissolve.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(event) => {
              // O alerta só fecha quando a action termina
              event.preventDefault();
              void confirm();
            }}
          >
            {pending ? t("coupleSettings.dissolve.confirming") : t("coupleSettings.dissolve.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
