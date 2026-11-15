// Etapas do planejamento do casal e regras de acesso (feature 012, research R9).

export type CouplePlanningStep = "income" | "expenses" | "review";

/** Os carimbos do planejamento do mês, já como booleanos. */
export type CouplePlanningStepState = {
  incomeSaved: boolean;
  expensesSaved: boolean;
  confirmed: boolean;
};

export type StepStatus = "current" | "done" | "upcoming";

/** Etapa de entrada: confirmado ou as duas salvas → Revisão; só a Receita → Gastos; senão Receita. */
export function resolveCouplePlanningStep(state: CouplePlanningStepState): CouplePlanningStep {
  if (state.confirmed || (state.incomeSaved && state.expensesSaved)) return "review";
  if (state.incomeSaved) return "expenses";
  return "income";
}

/** A Receita sempre abre; Gastos exige a Receita salva; Revisão exige as duas etapas salvas. */
export function canOpenStep(state: CouplePlanningStepState, step: CouplePlanningStep): boolean {
  if (step === "income") return true;
  if (step === "expenses") return state.incomeSaved || state.confirmed;
  return state.confirmed || (state.incomeSaved && state.expensesSaved);
}

/** Estado de cada etapa no indicador: a atual, as já abertas (concluídas) e as ainda fechadas. */
export function stepStatus(
  state: CouplePlanningStepState,
  step: CouplePlanningStep,
  current: CouplePlanningStep,
): StepStatus {
  if (step === current) return "current";
  return canOpenStep(state, step) ? "done" : "upcoming";
}
