import { getI18n } from "@/i18n/dictionaries";
import { IncomeForm } from "@/features/incomes/components/income-form";
import { IncomeList } from "@/features/incomes/components/income-list";
import { SectionTotal } from "@/features/planning/components/section-total";
import type { IncomeItem } from "@/features/planning/queries";

type IncomeSectionProps = {
  incomes: IncomeItem[];
  revenueCents: number;
};

/** Seção de ganhos: formulário em linha, lista e receita total (soma de todos os ganhos). */
export async function IncomeSection({ incomes, revenueCents }: IncomeSectionProps) {
  const { t } = await getI18n();
  return (
    <section aria-labelledby="incomes-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="incomes-title" className="text-xl font-semibold">
          {t("incomes.title")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("incomes.description")}</p>
      </div>
      <div className="rounded-2xl border bg-card p-4">
        <IncomeForm mode="create" />
      </div>
      <IncomeList incomes={incomes} />
      <SectionTotal label={t("incomes.total")} totalCents={revenueCents} />
    </section>
  );
}
