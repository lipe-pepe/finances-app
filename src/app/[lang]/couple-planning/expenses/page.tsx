import { redirect } from "next/navigation";
import { saveCouplePlannedExpenses } from "@/features/couple-planning/actions";
import { guardCoupleFlow } from "@/features/couple-planning/guards";
import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { getCoupleExpensesStep, getCouplePlanningState } from "@/features/couple-planning/queries";
import { EMPTY_LIST_ITEMS, getListItems } from "@/features/lists/queries";
import { getI18n } from "@/i18n/dictionaries";
import {
  COUPLE_PLANNING_STEP_PATHS,
  HOME_COUPLE_SEARCH,
  HOME_PATH,
} from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { canOpenStep, resolveCouplePlanningStep } from "@/lib/couple-planning-step";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// Etapa 2 do planejamento do casal: Gastos planejados (feature 012). Exige a Receita salva; senão
// abre a primeira etapa não salva (FR-025).
export default async function CouplePlanningExpensesPage() {
  const userId = await requireUserId();
  const month = getCurrentPlanningMonth(new Date());
  // Sem casal volta à Home; confirmado vai à página livre do casal (feature 015, FR-015b)
  await guardCoupleFlow(userId, month);
  const [state, data, listItems, { localizePath }] = await Promise.all([
    getCouplePlanningState(userId, month),
    getCoupleExpensesStep(userId, month),
    // Desejos do casal para o seletor dos gastos livres (feature 021)
    getListItems(userId, "couple", month),
    getI18n(),
  ]);
  if (!state || !data) {
    redirect(`${localizePath(HOME_PATH)}${HOME_COUPLE_SEARCH}`);
  }
  if (!canOpenStep(state, "expenses")) {
    redirect(localizePath(COUPLE_PLANNING_STEP_PATHS[resolveCouplePlanningStep(state)]));
  }

  return (
    <>
      <PlanningTitle month={month} />
      <PlanningStepper state={state} current="expenses" />
      <ExpensesStep
        month={month}
        initial={data.current}
        previous={data.previous}
        previousMonth={state.previousMonth}
        categories={data.categories}
        onSave={saveCouplePlannedExpenses}
        listItems={{ scope: "couple", items: listItems ?? EMPTY_LIST_ITEMS }}
      />
    </>
  );
}
