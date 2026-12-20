"use server";

import { getHomeMonthBundle, getHomeMonths, type HomeMonthBundle } from "@/features/home/queries";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { getCurrentUserSignupMonth } from "@/lib/auth";
import { getToday } from "@/lib/calendar";
import { authenticatedAction } from "@/lib/server-action";

/**
 * Lê os dados de outro mês para a Home (feature 009, contracts/server-actions.md). Só aceita meses
 * da lista do próprio usuário (do mês do cadastro até o atual, feature 025); qualquer outro →
 * NOT_FOUND. Devolve as duas abas do mês (feature 014); `couple` é null sem casal. Em mês fechado
 * com planejamento do casal confirmado, traz também o Fechamento do casal e o estado do acerto.
 * Só leitura: a troca de mês não vai para o endereço (FR-006).
 */
export async function loadHomeMonth(month: unknown): Promise<ActionResult<HomeMonthBundle>> {
  return authenticatedAction(async (userId) => {
    const today = getToday(new Date());
    const signupMonth = await getCurrentUserSignupMonth();
    if (!signupMonth) return fail({ code: "NOT_FOUND" });
    const months = getHomeMonths(today, signupMonth);
    if (typeof month !== "string" || !months.includes(month)) {
      return fail({ code: "NOT_FOUND" });
    }
    return ok(await getHomeMonthBundle(userId, month, today));
  });
}
