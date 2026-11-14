"use client";
// Client Component: lê as traduções do contexto, contém o InviteButton (cópia do link e toast) e
// tira o código de recusa do endereço depois de mostrá-lo.

import { HeartHandshake } from "lucide-react";
import { useEffect } from "react";
import { CoupleHeader } from "@/features/couple/components/couple-header";
import { InviteButton } from "@/features/couple/components/invite-button";
import type { CoupleView } from "@/features/couple/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { INVITE_ERROR_PARAM, inviteErrorMessageKey, type InviteError } from "@/lib/invite-path";

type CouplePanelProps = {
  /** Casal do usuário; null sem parceiro. */
  couple?: CoupleView | null;
  /** Recusa do convite vinda de `?invite=<código>` (feature 011, FR-010). */
  inviteError?: InviteError | null;
};

/** Painel da aba Casal (feature 011, contracts/ui.md). */
export function CouplePanel({ couple = null, inviteError = null }: CouplePanelProps) {
  const { t } = useI18n();

  // A mensagem aparece uma vez: recarregar a página não a repete
  useEffect(() => {
    if (!inviteError) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(INVITE_ERROR_PARAM);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [inviteError]);

  return (
    <div className="flex flex-col gap-4">
      {inviteError && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-medium text-destructive">
          {t(inviteErrorMessageKey(inviteError))}
        </p>
      )}
      {/* Com casal, só o cabeçalho: os dados financeiros do casal ficam fora desta feature (FR-002) */}
      {couple ? <CoupleHeader couple={couple} /> : <NoPartnerCard />}
    </div>
  );
}

/** Sem casal: aviso centralizado e o botão de convite, no estilo dos cartões de estado da Home. */
function NoPartnerCard() {
  const { t } = useI18n();
  return (
    <section
      aria-labelledby="couple-no-partner-title"
      className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-12 text-center"
    >
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink"
      >
        <HeartHandshake className="size-7" />
      </span>
      <h2 id="couple-no-partner-title" className="text-2xl font-semibold tracking-tight">
        {t("couple.noPartner")}
      </h2>
      <InviteButton />
    </section>
  );
}
