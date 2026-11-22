import { CalendarPlus } from "lucide-react";
import { getI18n } from "@/i18n/dictionaries";
import { monthInSentence } from "@/lib/planning-month";

/**
 * Aviso de mês sem planejamento (feature 010, FR-007): "Faça o planejamento de <mês>", a mesma
 * mensagem da Home (feature 009), sem copiar o mês anterior. Desde a feature 015 o botão
 * "Confirmar planejamento individual" fica ao lado, na página Planejamento.
 */
export async function PlanMonthNotice({ month }: { month: string }) {
  const { t, locale } = await getI18n();
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-3.5"
    >
      <CalendarPlus aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <p className="font-medium">{t("planning.planMonth", { month: monthInSentence(month, locale) })}</p>
    </div>
  );
}
