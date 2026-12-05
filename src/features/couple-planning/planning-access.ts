import "server-only";
import { revalidatePath } from "next/cache";
import {
  COUPLE_CONTROL_ROUTE,
  COUPLE_PLAN_PAGE_ROUTE,
  HOME_ROUTE,
  PLANNING_ROUTE,
} from "@/lib/app-routes";
import { fail } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { getCoupleContext } from "@/features/couple-planning/queries";

// Acesso ao planejamento do casal do mês, compartilhado pelas actions do casal e da lista de
// desejos (feature 021). Fica fora dos arquivos "use server", que só exportam Server Actions.

/** O mês que a tela mostrou ainda é o mês atual? (virada de mês com a tela aberta, R9) */
export function isCurrentMonth(month: string): boolean {
  return month === getCurrentPlanningMonth(new Date());
}

/**
 * Página livre do casal (feature 015, research R13): as actions por item exigem casal formado, mês
 * atual e o planejamento do casal do mês confirmado. Devolvem o id do planejamento do casal, ou o
 * erro que a action deve repassar.
 */
export async function resolveConfirmedPlanning(
  userId: string,
  month: string,
): Promise<{ planningId: string } | { error: ReturnType<typeof fail> }> {
  if (!isCurrentMonth(month)) return { error: fail({ code: "MONTH_CHANGED" }) };
  const couple = await getCoupleContext(userId);
  if (!couple) return { error: fail({ code: "NOT_FOUND" }) };
  const planning = await prisma.couplePlanning.findUnique({
    where: { coupleId_month: { coupleId: couple.coupleId, month: toDbDate(month) } },
    select: { id: true, confirmedAt: true },
  });
  if (!planning?.confirmedAt) return { error: fail({ code: "NOT_FOUND" }) };
  return { planningId: planning.id };
}

/** A parte do casal no Planejamento individual, a Home e a própria página mudam com cada item. */
export function revalidateCouplePlanPage(): void {
  revalidatePath(COUPLE_PLAN_PAGE_ROUTE, "page");
  revalidatePath(COUPLE_CONTROL_ROUTE, "page");
  revalidatePath(PLANNING_ROUTE, "page");
  revalidatePath(HOME_ROUTE, "page");
}
