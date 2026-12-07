"use client";
// Client Component: liga as Server Actions dos gastos individuais ao grupo editável, que grava na
// hora com carregamento e erro (PlanItemsGroup), como na página do casal.

import type { ReactNode } from "react";
import { createExpense, deleteExpense, updateExpense } from "@/features/expenses/actions";
import { PlanItemsGroup } from "@/features/couple-planning/components/plan-items-group";
import { PART_DOT_CLASSES } from "@/features/planning/components/part-colors";
import type { CategoryOption, ExpenseItem } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { centsToInputString } from "@/lib/money";
import type { PresentPart } from "@/lib/present-parts";

type PersonalPlanGroupProps = {
  part: PresentPart;
  categories: CategoryOption[];
  /** Gastos já filtrados pela parte */
  expenses: ExpenseItem[];
  /** Seletor da lista da parte: pendências ou desejos (features 021 e 023) */
  listPicker?: ReactNode;
  /** Planejado × valor da parte, logo abaixo do título */
  summary?: ReactNode;
  /** Linha bloqueada "Gastos do Casal", entre o formulário e a lista (feature 015) */
  leading?: ReactNode;
  /** Parte do usuário nos gastos do casal nesta parte, somada ao total */
  coupleShareCents?: number;
};

// Mesmos textos dos grupos da página do casal (feature 022, FR-014)
const TEXT_KEYS: Record<PresentPart, { title: string; empty: string; total: string }> = {
  essentials: {
    title: "couplePlanning.expenses.essentials",
    empty: "couplePlanning.expenses.essentialsEmpty",
    total: "couplePlanning.expenses.essentialsTotal",
  },
  free: {
    title: "couplePlanning.expenses.free",
    empty: "couplePlanning.expenses.freeEmpty",
    total: "couplePlanning.expenses.freeTotal",
  },
};

/**
 * Uma parte do Momento Presente no planejamento individual (feature 022, FR-013 a FR-015): o mesmo
 * grupo da página do casal, com as actions individuais. Editar muda só nome e valor; a categoria e
 * a parte do gasto continuam as de antes.
 */
export function PersonalPlanGroup({
  part,
  categories,
  expenses,
  listPicker,
  summary,
  leading,
  coupleShareCents = 0,
}: PersonalPlanGroupProps) {
  const { t, locale } = useI18n();
  const keys = TEXT_KEYS[part];

  return (
    <PlanItemsGroup
      title={t(keys.title)}
      dotClass={PART_DOT_CLASSES[part]}
      nameLabel={t("couplePlanning.expenses.itemName")}
      categoryMode="required"
      categories={categories}
      items={expenses}
      emptyMessage={t(keys.empty)}
      totalLabel={t(keys.total)}
      listPicker={listPicker}
      summary={summary}
      leading={leading}
      extraTotalCents={coupleShareCents}
      onCreate={(item) =>
        createExpense({
          name: item.name,
          amount: centsToInputString(item.amountCents, locale),
          categoryId: item.categoryId ?? "",
          part,
          locale,
        })
      }
      onUpdate={(id, values) => {
        const expense = expenses.find((candidate) => candidate.id === id);
        return updateExpense(id, {
          name: values.name,
          amount: centsToInputString(values.amountCents, locale),
          categoryId: expense?.categoryId ?? "",
          locale,
        });
      }}
      deleteAction={(id) => deleteExpense(id)}
    />
  );
}
