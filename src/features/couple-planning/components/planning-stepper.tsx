import { cn } from "cn";
import { Check } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { stepStatus, type PlanningStep, type PlanningStepState, type StepStatus } from "@/lib/planning-step";

const STEPS: PlanningStep[] = ["income", "expenses", "review"];

type PlanningStepperProps = {
  state: PlanningStepState;
  current: PlanningStep;
  /** Caminho de cada etapa; o do casal por padrão, o individual na feature 015 */
  stepPaths?: Record<PlanningStep, string>;
};

/**
 * Indicador de etapas (feature 012, FR-004): a atual com contorno da marca e número, as já
 * abertas com check e link, as futuras em cinza e sem link. Círculos pequenos (size-8) e de fundo
 * opaco, com a linha numa camada abaixo (feature 013, FR-014). Serve aos dois fluxos (casal e
 * individual): só os caminhos das etapas mudam (feature 015).
 */
export async function PlanningStepper({
  state,
  current,
  stepPaths = COUPLE_PLANNING_STEP_PATHS,
}: PlanningStepperProps) {
  const { t, localizePath } = await getI18n();
  const currentIndex = STEPS.indexOf(current);

  return (
    <nav aria-label={t("couplePlanning.steps.label")}>
      <ol className="flex items-start">
        {STEPS.map((step, index) => {
          const status = stepStatus(state, step, current);
          const label = t(`couplePlanning.steps.${step}`);
          const content = (
            <>
              <StepBadge status={status} number={index + 1} />
              <span
                className={cn(
                  "text-center text-xs font-medium",
                  status === "upcoming" ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {label}
              </span>
            </>
          );
          return (
            <li
              key={step}
              aria-current={status === "current" ? "step" : undefined}
              aria-disabled={status === "upcoming" ? "true" : undefined}
              className="relative flex flex-1 flex-col items-center"
            >
              {index > 0 && (
                // Linha até a etapa anterior: na cor da marca até a etapa atual
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-4 right-1/2 z-0 h-0.5 w-full -translate-y-1/2",
                    index <= currentIndex ? "bg-primary" : "bg-border",
                  )}
                />
              )}
              {status === "done" ? (
                <Link
                  href={localizePath(stepPaths[step])}
                  className="relative z-10 flex min-h-11 flex-col items-center gap-1.5 rounded-lg"
                >
                  {content}
                </Link>
              ) : (
                <div className="relative z-10 flex min-h-11 flex-col items-center gap-1.5">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StepBadge({ status, number }: { status: StepStatus; number: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 items-center justify-center rounded-full text-xs font-semibold",
        status === "current" && "border-2 border-primary-edge bg-primary-soft text-primary-ink",
        status === "done" && "bg-primary text-primary-foreground",
        status === "upcoming" && "bg-muted text-muted-foreground",
      )}
    >
      {status === "done" ? <Check className="size-4" strokeWidth={2.5} /> : number}
    </span>
  );
}
