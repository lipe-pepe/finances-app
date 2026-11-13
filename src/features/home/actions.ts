"use server";

import { getHomeMonthData, getHomeMonths, type HomeMonthData } from "@/features/home/queries";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getToday } from "@/lib/calendar";
import { authenticatedAction } from "@/lib/server-action";

/**
 * Lê os dados de outro mês para a Home (feature 009, contracts/server-actions.md). Só aceita meses
 * da lista do próprio usuário (do primeiro mês planejado até o atual); qualquer outro → NOT_FOUND.
 * Só leitura: a troca de mês não vai para o endereço (FR-006).
 */
export async function loadHomeMonth(month: unknown): Promise<ActionResult<HomeMonthData>> {
  return authenticatedAction(async (userId) => {
    const today = getToday(new Date());
    const months = await getHomeMonths(userId, today);
    if (typeof month !== "string" || !months.includes(month)) {
      return fail({ code: "NOT_FOUND" });
    }
    return ok(await getHomeMonthData(userId, month, today));
  });
}
