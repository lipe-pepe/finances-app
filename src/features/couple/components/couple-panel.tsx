"use client";
// Client Component: lê as traduções do contexto e contém o InviteButton (cópia do link e toast).

import { HeartHandshake } from "lucide-react";
import { CoupleHeader } from "@/features/couple/components/couple-header";
import { CouplePlanningCard } from "@/features/couple/components/couple-planning-card";
import type { CouplePlanningStatus } from "@/features/couple-planning/queries";
import { InviteButton } from "@/features/couple/components/invite-button";
import type { CoupleView } from "@/features/couple/queries";
import { useI18n } from "@/i18n/i18n-provider";

type CouplePanelProps = {
  /** Casal do usuário; null sem parceiro. */
  couple?: CoupleView | null;
  /** Planejamento do casal no mês atual (feature 012); null/ausente não mostra o bloco. */
  planning?: CouplePlanningStatus | null;
};

/** Painel da aba Casal (feature 011, contracts/ui.md). */
export function CouplePanel({ couple = null, planning = null }: CouplePanelProps) {
  if (!couple) return <NoPartnerCard />;
  // Com casal: o cabeçalho e o bloco do planejamento do casal (feature 012, FR-002); os demais
  // dados financeiros do casal ficam para outras features
  return (
    <div className="flex flex-col gap-6">
      <CoupleHeader couple={couple} />
      {planning && <CouplePlanningCard planning={planning} />}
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
