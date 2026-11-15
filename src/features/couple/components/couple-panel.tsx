"use client";
// Client Component: lê as traduções do contexto e contém o InviteButton (cópia do link e toast).

import { HeartHandshake } from "lucide-react";
import { CoupleHeader } from "@/features/couple/components/couple-header";
import { CoupleHomeView } from "@/features/couple-home/components/couple-home-view";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { InviteButton } from "@/features/couple/components/invite-button";
import type { CoupleView } from "@/features/couple/queries";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";

type CouplePanelProps = {
  /** Casal do usuário; null sem parceiro. */
  couple?: CoupleView | null;
  /** Dados do mês atual da aba Casal (feature 014); null/ausente não mostra o painel. */
  home?: CoupleHomeMonthData | null;
  /** Dia de hoje no fuso da aplicação */
  today?: string;
  /** Categorias do formulário de gasto do casal */
  categories?: CategoryOption[];
  /** Mês atual, "YYYY-MM-01", para o aviso de mês fechado */
  currentMonth?: string;
  /** Volta ao mês atual (botão do aviso de mês fechado) */
  onGoToCurrent?: () => void;
};

/** Painel da aba Casal (feature 011, contracts/ui.md). */
export function CouplePanel({
  couple = null,
  home = null,
  today = "",
  categories = [],
  currentMonth = "",
  onGoToCurrent = () => undefined,
}: CouplePanelProps) {
  if (!couple) return <NoPartnerCard />;
  // Com casal: o cabeçalho e o conteúdo do mês, conforme o estado dele (feature 014)
  return (
    <div className="flex flex-col gap-6">
      <CoupleHeader couple={couple} />
      {home && (
        <CoupleHomeView
          data={home}
          today={today}
          categories={categories}
          currentMonth={currentMonth}
          onGoToCurrent={onGoToCurrent}
        />
      )}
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
