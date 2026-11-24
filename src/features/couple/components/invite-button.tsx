"use client";
// Client Component: chama a action de convite, copia o link para a área de transferência e mostra o
// toast; sem permissão de cópia, mostra o link num campo só leitura.

import { useId, useState } from "react";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPartnerInvite } from "@/features/couple/actions";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import type { ActionError } from "@/lib/action-result";
import { invitePath } from "@/lib/invite-path";

/** Chave de mensagem do erro da action (as de validação já vêm como chave). */
function errorMessageKey(error: ActionError): string {
  if (error.code === "VALIDATION") return error.fieldErrors.invite?.[0] ?? "errors.generic";
  return "errors.generic";
}

/** Botão "Convidar parceiro" (feature 011, contracts/ui.md). */
export function InviteButton() {
  const { t } = useI18n();
  const localizedPath = useLocalizedPath();
  const { show } = useToast();
  const fieldId = useId();
  const [pending, setPending] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [fallbackLink, setFallbackLink] = useState<string | null>(null);

  async function invite() {
    setPending(true);
    setErrorKey(null);
    setFallbackLink(null);
    try {
      const result = await createPartnerInvite();
      if (!result.ok) {
        setErrorKey(errorMessageKey(result.error));
        return;
      }
      const link = `${window.location.origin}${localizedPath(invitePath(result.data.token))}`;
      try {
        await navigator.clipboard.writeText(link);
        show(t("couple.linkCopied"));
      } catch {
        setFallbackLink(link);
      }
    } catch {
      setErrorKey("errors.generic");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      <Button type="button" className="min-w-48" disabled={pending} onClick={() => void invite()}>
        {pending ? t("couple.inviting") : t("couple.invite")}
      </Button>
      {errorKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey)}
        </p>
      )}
      {fallbackLink && (
        <div className="flex w-full flex-col gap-2 text-left">
          <Label htmlFor={fieldId}>{t("couple.linkLabel")}</Label>
          <Input
            id={fieldId}
            readOnly
            value={fallbackLink}
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-11"
          />
          <p className="text-sm text-muted-foreground">{t("couple.copyFallback")}</p>
        </div>
      )}
    </div>
  );
}
