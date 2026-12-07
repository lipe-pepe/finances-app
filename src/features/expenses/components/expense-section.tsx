import type { ReactNode } from "react";
import { getI18n } from "@/i18n/dictionaries";
import { PlannedAmount } from "@/features/allocation/components/planned-amount";
import { PresentSplitSlider } from "@/features/allocation/components/present-split-slider";
import { PartBudget } from "@/features/expenses/components/part-budget";
import { PersonalPlanGroup } from "@/features/expenses/components/personal-plan-group";
import { CoupleShareRow } from "@/features/planning/components/couple-share-row";
import { OverBudgetAlert } from "@/features/planning/components/over-budget-alert";
import type { CategoryOption, ExpenseItem } from "@/features/planning/queries";
import type { CoupleShareCents } from "@/lib/couple-share";
import { sectionName } from "@/lib/planning-labels";
import { PRESENT_PARTS, type PartCents, type PresentPart } from "@/lib/present-parts";

type ExpenseSectionProps = {
  expenses: ExpenseItem[];
  categories: CategoryOption[];
  expensesTotalCents: number;
  expensesTotalCentsByPart: PartCents;
  revenueCents: number;
  /** Parte do usuário nos gastos do casal (feature 015); null sem casal */
  coupleShare?: CoupleShareCents | null;
  /** Seletores por parte: pendências nos essenciais e desejos nos livres (features 021 e 023) */
  listPickers?: Partial<Record<PresentPart, ReactNode>>;
};

/**
 * Seção do Momento Presente: planejado, divisão em partes (feature 006), alerta do Momento Presente
 * inteiro e as duas partes em sequência, gastos essenciais e depois livres, no mesmo formato da
 * página do casal (feature 022, FR-013 a FR-015). Cada parte mantém o planejado × valor da parte e a
 * linha bloqueada "Gastos do Casal" (divergência registrada no research R3).
 */
export async function ExpenseSection({
  expenses,
  categories,
  expensesTotalCents,
  expensesTotalCentsByPart,
  revenueCents,
  coupleShare = null,
  listPickers = {},
}: ExpenseSectionProps) {
  const i18n = await getI18n();
  const shareByPart = {
    essentials: coupleShare?.essentialsCents ?? 0,
    free: coupleShare?.freeCents ?? 0,
  };

  return (
    <section aria-labelledby="expenses-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="expenses-title" className="text-xl font-semibold">
          {sectionName(i18n, "expenses")}
        </h2>
        <PlannedAmount section="expenses" revenueCents={revenueCents} />
      </div>
      <div className="rounded-2xl border bg-card p-4">
        <PresentSplitSlider revenueCents={revenueCents} />
      </div>
      <OverBudgetAlert section="expenses" revenueCents={revenueCents} totalCents={expensesTotalCents} />
      <div className="flex flex-col gap-9 rounded-xl border bg-card p-5">
        {PRESENT_PARTS.map((part) => (
          <PersonalPlanGroup
            key={part}
            part={part}
            categories={categories}
            expenses={expenses.filter((expense) => expense.part === part)}
            listPicker={listPickers[part]}
            coupleShareCents={shareByPart[part]}
            summary={
              <PartBudget
                part={part}
                revenueCents={revenueCents}
                plannedCents={expensesTotalCentsByPart[part]}
                showName={false}
              />
            }
            leading={
              shareByPart[part] > 0 ? (
                <ul className="border-b">
                  <CoupleShareRow
                    name={i18n.t("planning.coupleShare.name")}
                    hint={i18n.t("planning.coupleShare.locked")}
                    amount={i18n.formatMoney(shareByPart[part])}
                  />
                </ul>
              ) : undefined
            }
          />
        ))}
      </div>
    </section>
  );
}
