"use client";
// Client Component: lê textos e idioma do contexto de idioma e é desenhado dentro do CoupleHomeView
// (cliente), junto dos outros avisos da aba Casal.

import { CalendarPlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { PLANNING_PATH, withView } from "@/lib/app-routes";
import { monthInSentence } from "@/lib/planning-month";

/**
 * Aviso de planejamento individual pendente (feature 015, FR-016 e FR-017): "Falta o seu
 * planejamento individual de <mês>", com o botão que leva à página Planejamento, onde se faz o
 * planejamento ou se confirma o que já existe. Tom neutro (não é erro) e ícone sempre com texto.
 * Sem `role="status"`: esse papel é dos avisos de limite, e um aviso fixo não precisa ser anunciado.
 */
export function PersonalPlanningNotice({ month }: { month: string }) {
  const { t, locale } = useI18n();
  const localizedPath = useLocalizedPath();
  return (
    <div
      data-testid="personal-planning-notice"
      className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-3.5 tablet:flex-row tablet:items-center tablet:justify-between"
    >
      <p className="flex items-center gap-3 font-medium">
        <CalendarPlus aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        {t("home.personalPlanningPending", { month: monthInSentence(month, locale) })}
      </p>
      <Button asChild variant="outline" className="min-h-11">
        <Link href={localizedPath(withView(PLANNING_PATH, "individual"))}>{t("home.personalPlanningPendingAction")}</Link>
      </Button>
    </div>
  );
}
