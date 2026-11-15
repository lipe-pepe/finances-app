import { cn } from "cn";
import { Check } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";
import { COUPLE_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import {
  stepStatus,
  type CouplePlanningStep,
  type CouplePlanningStepState,
  type StepStatus,
} from "@/lib/couple-planning-step";

const STEPS: CouplePlanningStep[] = ["income", "expenses", "review"];

type PlanningStepperProps = {
  state: CouplePlanningStepState;
  current: CouplePlanningStep;
};

/**
 * Indicador de etapas (feature 012, FR-004): a atual com contorno da marca e número, as já
 * abertas com check e link, as futuras em cinza e sem link.
 */
export async function PlanningStepper({ state, current }: PlanningStepperProps) {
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
                  "text-center text-xs font-medium tablet:text-sm",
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
                    "absolute top-5 right-1/2 h-0.5 w-full -translate-y-1/2",
                    index <= currentIndex ? "bg-primary" : "bg-border",
                  )}
                />
              )}
              {status === "done" ? (
                <Link
                  href={localizePath(COUPLE_PLANNING_STEP_PATHS[step])}
                  className="relative flex min-h-11 flex-col items-center gap-1.5 rounded-lg"
                >
                  {content}
                </Link>
              ) : (
                <div className="relative flex min-h-11 flex-col items-center gap-1.5">{content}</div>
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
        "flex size-10 items-center justify-center rounded-full text-sm font-semibold",
        status === "current" && "border-2 border-primary bg-background text-primary",
        status === "done" && "bg-primary text-primary-foreground",
        status === "upcoming" && "bg-muted text-muted-foreground",
      )}
    >
      {status === "done" ? <Check className="size-5" strokeWidth={2.5} /> : number}
    </span>
  );
}
