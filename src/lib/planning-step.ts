// Etapas de um fluxo de planejamento (casal, feature 012; individual, feature 015) e regras de acesso.
// Os dois fluxos têm os mesmos três carimbos, então as regras são genéricas (research R1 e R9).

export type PlanningStep = "income" | "expenses" | "review";

/** Os carimbos do planejamento do mês, já como booleanos. */
export type PlanningStepState = {
  incomeSaved: boolean;
  expensesSaved: boolean;
  confirmed: boolean;
};

export type StepStatus = "current" | "done" | "upcoming";

/** Etapa de entrada: confirmado ou as duas salvas → Revisão; só a Receita → Gastos; senão Receita. */
export function resolvePlanningStep(state: PlanningStepState): PlanningStep {
  if (state.confirmed || (state.incomeSaved && state.expensesSaved)) return "review";
  if (state.incomeSaved) return "expenses";
  return "income";
}

/** A Receita sempre abre; Gastos exige a Receita salva; Revisão exige as duas etapas salvas. */
export function canOpenStep(state: PlanningStepState, step: PlanningStep): boolean {
  if (step === "income") return true;
  if (step === "expenses") return state.incomeSaved || state.confirmed;
  return state.confirmed || (state.incomeSaved && state.expensesSaved);
}

/** Estado de cada etapa no indicador: a atual, as já abertas (concluídas) e as ainda fechadas. */
export function stepStatus(
  state: PlanningStepState,
  step: PlanningStep,
  current: PlanningStep,
): StepStatus {
  if (step === current) return "current";
  return canOpenStep(state, step) ? "done" : "upcoming";
}
