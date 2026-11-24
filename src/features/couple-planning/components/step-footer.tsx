"use client";
// Client Component: o botão principal acompanha o estado de envio da etapa (carregamento e
// desativação durante o salvamento), que existe só no navegador.

import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";

type StepFooterProps = {
  /** Aviso à esquerda, com o ícone de informação (ex.: "Não se preocupe…") */
  notice: string;
  /** Botão principal: texto, texto durante o envio e se está enviando */
  primaryLabel: string;
  pendingLabel: string;
  pending: boolean;
  /** `submit` envia o formulário da etapa; `button` usa `onPrimary` */
  primaryType?: "submit" | "button";
  onPrimary?: () => void;
  /** Botões à esquerda do principal (ex.: Voltar) */
  secondary?: ReactNode;
  /** Chave de mensagem do erro do envio, mostrada em `role="alert"` */
  errorKey?: string | null;
};

/** Rodapé das etapas (feature 012, FR-005/FR-007): aviso à esquerda e botões à direita. */
export function StepFooter({
  notice,
  primaryLabel,
  pendingLabel,
  pending,
  primaryType = "submit",
  onPrimary,
  secondary,
  errorKey,
}: StepFooterProps) {
  const { t } = useI18n();
  return (
    <div className="sticky bottom-0 z-10 -mx-4 border-t bg-background px-4 py-3 tablet:-mx-6 tablet:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-3">
        {errorKey && (
          <p role="alert" className="text-sm text-destructive">
            {t(errorKey)}
          </p>
        )}
        <div className="flex flex-col gap-3 tablet:flex-row tablet:items-center tablet:justify-between">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info aria-hidden="true" className="size-4 shrink-0" />
            {notice}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {secondary}
            <Button
              type={primaryType}
              onClick={primaryType === "button" ? onPrimary : undefined}
              disabled={pending}
              aria-busy={pending}
            >
              {pending ? pendingLabel : primaryLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
