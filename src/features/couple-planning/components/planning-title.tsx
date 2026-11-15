import { getI18n } from "@/i18n/dictionaries";
import { monthInSentence } from "@/lib/planning-month";

/** Título do fluxo: "Planejamento de <mês planejado>" (feature 012, FR-004). */
export async function PlanningTitle({ month }: { month: string }) {
  const { t, locale } = await getI18n();
  return (
    <h2 className="text-3xl font-bold tracking-tight tablet:text-4xl">
      {t("couplePlanning.title", { month: monthInSentence(month, locale) })}
    </h2>
  );
}
