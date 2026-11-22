import { Heart } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { deleteActualExpense } from "@/features/control/actions";
import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import type { ActualExpenseItem } from "@/features/control/queries";
import { DeleteConfirmDialog } from "@/features/planning/components/delete-confirm-dialog";
import { PartBadge } from "@/features/planning/components/part-badge";
import type { CategoryOption } from "@/features/planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { categoryDisplayName } from "@/lib/category-style";

type ActualExpenseListProps = {
  actualExpenses: ActualExpenseItem[];
  categories: CategoryOption[];
  /** Mostra a categoria de cada gasto (seleção "Todos" do dashboard) */
  showCategory: boolean;
};

/**
 * Lista de gastos realizados do mês, com editar e apagar por item (FR-012, FR-016). Renderizada
 * dentro do ControlDashboard (cliente), por isso usa o I18nProvider. Os gastos do casal que o
 * usuário registrou (`source = "couple"`, feature 015) vêm com o coração rosa e o rótulo "Gasto do
 * casal", sem editar nem apagar.
 */
export function ActualExpenseList({
  actualExpenses,
  categories,
  showCategory,
}: ActualExpenseListProps) {
  const { t, formatMoney, formatDate } = useI18n();
  if (actualExpenses.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("control.empty")}</p>;
  }

  return (
    <ul className="divide-y border-b">
      {actualExpenses.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3">
          <CategoryIcon categoryName={item.categoryName} />
          <div className="flex min-w-0 flex-1 basis-40 flex-col">
            <span className="truncate font-semibold">{item.name}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <time dateTime={item.spentOn}>{formatDate(item.spentOn)}</time>
              {showCategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{categoryDisplayName(t, item.categoryName)}</span>
                </>
              )}
              {/* A parte aparece sempre, mesmo com uma categoria selecionada (FR-016) */}
              <span aria-hidden="true">·</span>
              <PartBadge part={item.part} />
              {item.source === "couple" && (
                // O coração vem sempre com o texto, para não depender só da cor
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-brand-ink">
                    <Heart aria-hidden="true" className="size-3.5 fill-current" />
                    {t("control.coupleExpenseLabel")}
                  </span>
                </>
              )}
            </span>
          </div>
          <span className="font-semibold tabular-nums">{formatMoney(item.amountCents)}</span>
          {item.source === "personal" && (
            <div className="flex flex-wrap items-center justify-end gap-1 has-[form]:w-full">
              <ActualExpenseForm mode="edit" actualExpense={item} categories={categories} />
              <DeleteConfirmDialog
                itemName={item.name}
                action={deleteActualExpense.bind(null, item.id)}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
