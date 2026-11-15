"use client";
// Client Component: AlertDialog (Radix) controlado pelo guard de alterações não salvas.

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useI18n } from "@/i18n/i18n-provider";

type UnsavedChangesDialogProps = {
  open: boolean;
  /** "Continuar editando": fecha o alerta e mantém os dados */
  onStay: () => void;
  /** "Sair sem salvar": segue para o link clicado e descarta os dados */
  onLeave: () => void;
};

/** Alerta do app ao sair de uma etapa com dados não salvos (feature 012, FR-011). */
export function UnsavedChangesDialog({ open, onStay, onLeave }: UnsavedChangesDialogProps) {
  const { t } = useI18n();
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onStay()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("couplePlanning.unsaved.title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("couplePlanning.unsaved.description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("couplePlanning.unsaved.stay")}</AlertDialogCancel>
          <AlertDialogAction onClick={onLeave}>{t("couplePlanning.unsaved.leave")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
