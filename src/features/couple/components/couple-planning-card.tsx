"use client";
// Client Component: fica dentro do CouplePanel (cliente) e lê as traduções do contexto.

import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { CouplePlanningStatus } from "@/features/couple-planning/queries";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { COUPLE_PLANNING_PATH } from "@/lib/app-routes";
import { monthInSentence } from "@/lib/planning-month";

/**
 * Bloco da aba Casal (feature 012, FR-002): sem planejamento confirmado, "Faça o planejamento de
 * <mês>" e o botão Planejar; com ele, só o atalho Acessar planejamento. Os dois levam ao fluxo.
 */
export function CouplePlanningCard({ planning }: { planning: CouplePlanningStatus }) {
  const { t, locale } = useI18n();
  const localizedPath = useLocalizedPath();
  const href = localizedPath(COUPLE_PLANNING_PATH);

  if (planning.confirmed) {
    return (
      <div className="flex">
        <Button asChild variant="outline">
          <Link href={href}>
            <ClipboardList aria-hidden="true" />
            {t("couple.planning.access")}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 tablet:flex-row tablet:items-center tablet:justify-between">
      <p className="text-lg font-semibold">
        {t("couple.planning.prompt", { month: monthInSentence(planning.month, locale) })}
      </p>
      <Button asChild>
        <Link href={href}>{t("couple.planning.plan")}</Link>
      </Button>
    </section>
  );
}
