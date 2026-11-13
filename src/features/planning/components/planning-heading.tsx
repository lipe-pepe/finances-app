import { getI18n } from "@/i18n/dictionaries";
import { formatPlanningMonth } from "@/lib/planning-month";

/** Título do Planejamento com o mês que está sendo planejado (feature 010, FR-002). */
export async function PlanningHeading({ month }: { month: string }) {
  const { t, locale } = await getI18n();
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-4xl font-bold tracking-tight">{t("planning.title")}</h2>
      <p className="text-sm font-medium text-muted-foreground">
        {t("planning.monthLabel", { month: formatPlanningMonth(month, locale) })}
      </p>
      <p className="text-muted-foreground">{t("planning.subtitle")}</p>
    </div>
  );
}
