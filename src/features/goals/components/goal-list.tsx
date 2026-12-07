import { CategoryIconTooltip } from "@/components/category-icon-tooltip";
import { deleteGoal } from "@/features/goals/actions";
import { GoalForm } from "@/features/goals/components/goal-form";
import { CoupleShareRow } from "@/features/planning/components/couple-share-row";
import { DeleteConfirmDialog } from "@/features/planning/components/delete-confirm-dialog";
import type { CategoryOption, GoalItem } from "@/features/planning/queries";
import { getI18n } from "@/i18n/dictionaries";
import { categoryDisplayName } from "@/lib/category-style";

type GoalListProps = {
  goals: GoalItem[];
  categories: CategoryOption[];
  /** Parte do usuário nas metas do casal; a linha bloqueada só aparece com valor > 0 */
  coupleShareCents?: number;
};

/**
 * Lista de metas do Momento Futuro (renderizada no servidor), com editar e apagar por item. Com a
 * parte do casal, ela vem como a linha bloqueada "Gastos do Casal" (feature 015).
 */
export async function GoalList({ goals, categories, coupleShareCents = 0 }: GoalListProps) {
  const { t, formatMoney } = await getI18n();
  if (goals.length === 0 && coupleShareCents <= 0) {
    return <p className="text-sm text-muted-foreground">{t("goals.empty")}</p>;
  }

  return (
    <ul className="divide-y border-b">
      {coupleShareCents > 0 && (
        <CoupleShareRow
          name={t("planning.coupleShare.name")}
          hint={t("planning.coupleShare.locked")}
          amount={formatMoney(coupleShareCents)}
        />
      )}
      {goals.map((goal) => (
        <li key={goal.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3">
          <CategoryIconTooltip categoryName={goal.categoryName} />
          <div className="flex min-w-0 flex-1 basis-40 flex-col">
            <span className="truncate font-semibold">{goal.name}</span>
            {goal.listItemTotalCents != null && (
              <span className="text-sm text-muted-foreground">
                {t("lists.goalTotal", { amount: formatMoney(goal.listItemTotalCents) })}
              </span>
            )}
            <span className="text-sm text-muted-foreground">
              {categoryDisplayName(t, goal.categoryName)}
            </span>
          </div>
          <span className="font-semibold tabular-nums">{formatMoney(goal.amountCents)}</span>
          <div className="flex flex-wrap items-center justify-end gap-1 has-[form]:w-full">
            <GoalForm mode="edit" goal={goal} categories={categories} />
            <DeleteConfirmDialog itemName={goal.name} action={deleteGoal.bind(null, goal.id)} />
          </div>
        </li>
      ))}
    </ul>
  );
}
