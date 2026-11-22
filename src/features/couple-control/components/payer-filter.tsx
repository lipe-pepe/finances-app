"use client";
// Client Component: botões alternáveis cujo valor é o estado do painel (pai) que filtra a lista.

import { useI18n } from "@/i18n/i18n-provider";
import type { CoupleControlPerson } from "@/lib/couple-control";
import { cn } from "@/lib/utils";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";

type PayerFilterProps = {
  people: CoupleControlPerson[];
  /** Id de quem pagou, ou null para Todos */
  value: string | null;
  onChange: (userId: string | null) => void;
};

const OPTION_CLASSES =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const SELECTED_CLASSES = "border-foreground bg-foreground text-background";
const IDLE_CLASSES = "bg-card text-foreground hover:bg-muted";

/**
 * Filtro de quem pagou: Todos e as duas pessoas (feature 016, FR-010a). A cor da pessoa nunca
 * aparece sem o primeiro nome.
 */
export function PayerFilter({ people, value, onChange }: PayerFilterProps) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t("coupleControl.payerLabel")} className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={value === null}
        className={cn(OPTION_CLASSES, value === null ? SELECTED_CLASSES : IDLE_CLASSES)}
        onClick={() => onChange(null)}
      >
        {t("coupleControl.allPayers")}
      </button>
      {people.map((person) => (
        <button
          key={person.userId}
          type="button"
          aria-pressed={value === person.userId}
          className={cn(OPTION_CLASSES, value === person.userId ? SELECTED_CLASSES : IDLE_CLASSES)}
          onClick={() => onChange(person.userId)}
        >
          <span
            aria-hidden="true"
            className={cn("size-2.5 shrink-0 rounded-full", USER_COLOR_BG_CLASSES[person.color])}
          />
          {person.firstName}
        </button>
      ))}
    </div>
  );
}
