"use client";
// Client Component: contém o NoPartnerCard e o painel do mês do casal, que dependem do navegador.

import { CoupleHeader } from "@/features/couple/components/couple-header";
import type { CoupleMonthControl } from "@/features/couple-control/queries";
import { CoupleHomeView } from "@/features/couple-home/components/couple-home-view";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import type { CoupleView } from "@/features/couple/queries";
import type { CategoryOption } from "@/features/planning/queries";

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
  /** Fechamento do casal, em mês fechado com planejamento confirmado (feature 025) */
  closing?: CoupleMonthControl | null;
  /** O acerto do mês está marcado como acertado (feature 025) */
  settled?: boolean;
  /** O mês atual já está planejado pelo casal (Fechamento, FR-030) */
  currentPlanned?: boolean;
};

/** Painel da aba Casal (feature 011, contracts/ui.md). */
export function CouplePanel({
  couple = null,
  home = null,
  today = "",
  categories = [],
  currentMonth = "",
  closing = null,
  settled = false,
  currentPlanned = false,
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
          closing={closing}
          settled={settled}
          currentPlanned={currentPlanned}
        />
      )}
    </div>
  );
}
