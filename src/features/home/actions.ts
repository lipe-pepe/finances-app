"use server";

import { getCoupleHomeMonthData } from "@/features/couple-home/queries";
import { getHomeMonthData, getHomeMonths, type HomeMonthBundle } from "@/features/home/queries";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getToday } from "@/lib/calendar";
import { authenticatedAction } from "@/lib/server-action";

/**
 * Lê os dados de outro mês para a Home (feature 009, contracts/server-actions.md). Só aceita meses
 * da lista do próprio usuário (do primeiro mês planejado, individual ou do casal, até o atual);
 * qualquer outro → NOT_FOUND. Devolve as duas abas do mês (feature 014); `couple` é null sem casal.
 * Só leitura: a troca de mês não vai para o endereço (FR-006).
 */
export async function loadHomeMonth(month: unknown): Promise<ActionResult<HomeMonthBundle>> {
  return authenticatedAction(async (userId) => {
    const today = getToday(new Date());
    const months = await getHomeMonths(userId, today);
    if (typeof month !== "string" || !months.includes(month)) {
      return fail({ code: "NOT_FOUND" });
    }
    const [individual, couple] = await Promise.all([
      getHomeMonthData(userId, month, today),
      getCoupleHomeMonthData(userId, month, today),
    ]);
    return ok({ individual, couple });
  });
}
