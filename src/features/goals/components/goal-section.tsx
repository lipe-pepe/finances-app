import { PlannedAmount } from "@/features/allocation/components/planned-amount";
import { GoalComposer } from "@/features/goals/components/goal-composer";
import { GoalList } from "@/features/goals/components/goal-list";
import type { ListItem } from "@/features/lists/queries";
import { OverBudgetAlert } from "@/features/planning/components/over-budget-alert";
import { SectionTotal } from "@/features/planning/components/section-total";
import type { CategoryOption, GoalItem } from "@/features/planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import type { CoupleShareCents } from "@/lib/couple-share";
import { sectionName, sectionTotalLabel } from "@/lib/planning-labels";

type GoalSectionProps = {
  goals: GoalItem[];
  categories: CategoryOption[];
  goalsTotalCents: number;
  revenueCents: number;
  /** Parte do usuário nas metas do casal (feature 015); null sem casal */
  coupleShare?: CoupleShareCents | null;
  /** Itens da Lista de Metas do seletor (feature 023) */
  goalListItems?: ListItem[];
};

/** Seção do Momento Futuro: planejado, alerta, formulário em linha, lista e soma das metas. */
export async function GoalSection({
  goals,
  categories,
  goalsTotalCents,
  revenueCents,
  coupleShare = null,
  goalListItems = [],
}: GoalSectionProps) {
  const i18n = await getI18n();
  return (
    <section aria-labelledby="goals-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="goals-title" className="text-xl font-semibold">
          {sectionName(i18n, "goals")}
        </h2>
        <PlannedAmount section="goals" revenueCents={revenueCents} />
      </div>
      <OverBudgetAlert section="goals" revenueCents={revenueCents} totalCents={goalsTotalCents} />
      <GoalComposer
        title={
          <h3 className="flex min-w-0 items-center gap-2 font-semibold">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-future" />
            {i18n.t("couplePlanning.expenses.goals")}
          </h3>
        }
        categories={categories}
        scope="individual"
        items={goalListItems}
      />
      <GoalList goals={goals} categories={categories} coupleShareCents={coupleShare?.goalsCents ?? 0} />
      <SectionTotal label={sectionTotalLabel(i18n, "goals")} totalCents={goalsTotalCents} />
    </section>
  );
}
