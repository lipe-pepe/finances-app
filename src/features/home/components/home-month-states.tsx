"use client";
// Client Component: cartões de estado do mês, exibidos dentro da HomeView (cliente) conforme o mês
// escolhido no select.

import { CalendarPlus, CalendarX, Lock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { PLANNING_PATH, withView } from "@/lib/app-routes";
import { formatPlanningMonth, monthInSentence } from "@/lib/planning-month";

/** Mês fechado: no lugar do formulário, o aviso e o botão para voltar ao mês atual (FR-018). */
export function ClosedMonthNotice({
  currentMonth,
  onGoToCurrent,
}: {
  currentMonth: string;
  onGoToCurrent: () => void;
}) {
  const { t, locale } = useI18n();
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm">
        <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        {t("home.closedNotice")}
      </p>
      <Button type="button" variant="outline" onClick={onGoToCurrent}>
        {t("home.goToCurrent", { month: formatPlanningMonth(currentMonth, locale) })}
      </Button>
    </div>
  );
}

/**
 * Mês atual sem planejamento: convite a planejar, com o botão Planejar (FR-019). `href` é o fluxo
 * de planejamento: o individual por padrão, ou o do casal na aba Casal (feature 014).
 */
export function UnplannedMonthCard({ month, href = withView(PLANNING_PATH, "individual") }: { month: string; href?: string }) {
  const { t, locale } = useI18n();
  const localizedPath = useLocalizedPath();
  return (
    <section
      aria-labelledby="home-unplanned-title"
      className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-12 text-center"
    >
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary-ink"
      >
        <CalendarPlus className="size-7" />
      </span>
      <h2 id="home-unplanned-title" className="text-2xl font-semibold tracking-tight">
        {t("planning.planMonth", { month: monthInSentence(month, locale) })}
      </h2>
      <Button asChild className="min-w-40">
        <Link href={localizedPath(href)}>{t("home.planButton")}</Link>
      </Button>
    </section>
  );
}

/** Mês fechado que nunca foi planejado (FR-019a): só o aviso, sem botão. */
export function NotPlannedMonthCard() {
  const { t } = useI18n();
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 rounded-2xl border border-dashed bg-card px-6 py-12 text-center"
    >
      <CalendarX aria-hidden="true" className="size-6 shrink-0 text-muted-foreground" />
      <p className="text-lg font-medium">{t("home.notPlanned")}</p>
    </div>
  );
}
