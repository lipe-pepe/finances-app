import "server-only";
import { getCoupleMonthControl } from "@/features/couple-control/queries";
import { getHomeMonthData } from "@/features/home/queries";
import type { ClosingEmailView } from "@/lib/closing-emails";
import { computeClosingResult, type ClosingResult } from "@/lib/month-closing";
import { sumActualCents } from "@/lib/spending";

/**
 * Prévia do Fechamento de um mês fechado, calculada com o mesmo código das telas do Fechamento
 * (feature 025): `MonthClosingView` no individual e `CoupleMonthClosingView` no casal. Assim o valor
 * do email nunca diverge do app (FR-004, SC-003). `null` se o casal já não tem o mês confirmado.
 */
export async function getClosingPreview(
  userId: string,
  month: string,
  view: ClosingEmailView,
  today: string,
): Promise<ClosingResult | null> {
  if (view === "couple") {
    const control = await getCoupleMonthControl(userId, month);
    if (!control) return null;
    return computeClosingResult({
      plannedCents: control.presentLimitCents,
      spentCents: sumActualCents(control.expenses),
    });
  }
  const data = await getHomeMonthData(userId, month, today);
  return computeClosingResult({
    plannedCents: data.limits.presentLimitCents,
    spentCents: sumActualCents(data.actualExpenses),
  });
}
