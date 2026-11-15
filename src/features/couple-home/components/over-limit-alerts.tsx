"use client";
// Client Component: lê as traduções e a moeda do contexto; fica dentro da CoupleHomeView (cliente).

import { TriangleAlert } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import type { OverLimitAlert } from "@/lib/couple-limits";

type AlertPerson = { userId: string; firstName: string; limitCents: number };

/**
 * Avisos acima do painel (feature 014, FR-006): um por pessoa que gastou mais que o próprio limite.
 * O aviso lista o primeiro nome e o excesso em texto, não só em cor, e não depende do filtro.
 */
export function OverLimitAlerts({ alerts }: { alerts: OverLimitAlert<AlertPerson>[] }) {
  const { t, formatMoney } = useI18n();
  if (alerts.length === 0) return null;

  return (
    <div role="status">
      <ul className="flex flex-col gap-2">
        {alerts.map(({ person, excessCents }) => (
          <li
            key={person.userId}
            className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-danger-soft px-4 py-3 text-sm font-semibold text-destructive"
          >
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            {t("couple.home.overLimit", { name: person.firstName, amount: formatMoney(excessCents) })}
          </li>
        ))}
      </ul>
    </div>
  );
}
