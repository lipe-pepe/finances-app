"use client";
// Client Component: guarda a pessoa que filtra o painel e reúne os blocos da aba Casal no mês.

import { useState } from "react";
import { CoupleMonthOverview } from "@/features/couple-home/components/couple-month-overview";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { getMonthRange } from "@/lib/calendar";
import { formatPlanningMonth } from "@/lib/planning-month";

type CoupleHomeViewProps = {
  data: CoupleHomeMonthData;
  /** Dia de hoje no fuso da aplicação */
  today: string;
};

/**
 * Conteúdo da aba Casal no mês (feature 014): a seção "Gastos do casal no mês" com o painel das
 * duas pessoas e de Juntos. O filtro de pessoa vale só para o mês e a aba abertos.
 */
export function CoupleHomeView({ data, today }: CoupleHomeViewProps) {
  const { t, locale } = useI18n();
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const monthLabel = formatPlanningMonth(data.month, locale);
  // No mês atual o gráfico vai até hoje; num mês fechado, até o último dia do mês
  const endDate = data.status === "open" ? today : getMonthRange(data.month).last;

  return (
    <section aria-label={t("couple.home.sectionLabel")} className="flex min-w-0 flex-col gap-5">
      <CoupleMonthOverview
        data={data}
        endDate={endDate}
        monthLabel={monthLabel}
        activeUserId={activeUserId}
        onSelect={setActiveUserId}
      />
    </section>
  );
}
