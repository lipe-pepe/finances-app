// Sem diretiva: é renderizado dentro de `CouplePlanTabs` (Client Component), que já a traz.

import type { CouplePlanSplitPerson } from "@/features/couple-planning/queries";
import { useI18n } from "@/i18n/i18n-provider";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";

type CoupleSplitSummaryProps = {
  /** Usuário logado primeiro */
  people: CouplePlanSplitPerson[];
  moment: "present" | "future";
};

/**
 * Quanto cabe a cada pessoa no total da aba (feature 017, FR-002 a FR-005): bolinha na cor dela
 * junto do primeiro nome (a cor nunca aparece sozinha), o valor e a porcentagem da renda.
 */
export function CoupleSplitSummary({ people, moment }: CoupleSplitSummaryProps) {
  const { t, formatMoney } = useI18n();
  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <h3 className="font-semibold">{t("couplePlanPage.splitTitle")}</h3>
      <ul aria-label={t("couplePlanPage.splitLabel")} className="flex flex-col gap-2">
        {people.map((person) => (
          <li key={person.userId} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`size-3 shrink-0 rounded-full ${USER_COLOR_BG_CLASSES[person.color]}`}
              />
              <span className="font-medium">{person.firstName}</span>
            </span>
            <span className="flex items-baseline gap-2 tabular-nums">
              <span className="font-semibold">
                {formatMoney(moment === "present" ? person.presentCents : person.futureCents)}
              </span>
              <span className="text-sm text-muted-foreground">{person.percent}%</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
