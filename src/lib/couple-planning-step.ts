// Nomes antigos das regras de etapa, mantidos para quem ainda importa do fluxo do casal.
// As regras vivem em planning-step.ts, compartilhadas com o fluxo individual (feature 015).

export {
  canOpenStep,
  resolvePlanningStep as resolveCouplePlanningStep,
  stepStatus,
  type PlanningStep as CouplePlanningStep,
  type PlanningStepState as CouplePlanningStepState,
  type StepStatus,
} from "@/lib/planning-step";
