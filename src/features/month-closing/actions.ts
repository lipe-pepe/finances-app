"use server";

import { revalidatePath } from "next/cache";
import { getCoupleMonthControl } from "@/features/couple-control/queries";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { dismissInputSchema, settlementInputSchema } from "@/features/month-closing/schemas";
import { settlementOfMonth } from "@/features/month-closing/settlement";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { HOME_ROUTE } from "@/lib/app-routes";
import { getCurrentUserSignupMonth } from "@/lib/auth";
import { getToday, toDbDate } from "@/lib/calendar";
import { getPreviousPlanningMonth, isClosedMonth, toPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";

// Actions do Fechamento do mês (feature 025, contracts/server-actions.md). A escrita das duas
// tabelas passa só por aqui: o RLS delas é de leitura.

/**
 * Valida o mês do acerto e devolve o casal: o mês precisa estar fechado e na lista do usuário
 * (do cadastro em diante), o usuário precisa ter casal e o casal precisa ter planejamento
 * confirmado no mês com acerto em dívida. Qualquer falha → null (NOT_FOUND).
 */
async function resolveSettlementTarget(
  userId: string,
  input: unknown,
): Promise<{ coupleId: string; month: string } | null> {
  const parsed = settlementInputSchema.safeParse(input);
  if (!parsed.success) return null;
  const { month } = parsed.data;

  const [signupMonth, context] = await Promise.all([
    getCurrentUserSignupMonth(),
    getCoupleContext(userId),
  ]);
  const currentMonth = toPlanningMonth(getToday(new Date()));
  if (!signupMonth || !context) return null;
  if (!isClosedMonth(month, currentMonth) || month < signupMonth) return null;

  const control = await getCoupleMonthControl(userId, month);
  if (!control || settlementOfMonth(control).kind !== "debt") return null;
  return { coupleId: context.coupleId, month };
}

/** Marca o acerto do casal no mês como acertado. Marcar de novo é ok (idempotente). */
export async function markCoupleSettlement(input: unknown): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const target = await resolveSettlementTarget(userId, input);
    if (!target) return fail({ code: "NOT_FOUND" });

    const month = toDbDate(target.month);
    await prisma.coupleSettlement.upsert({
      where: { coupleId_month: { coupleId: target.coupleId, month } },
      create: { coupleId: target.coupleId, month },
      update: {},
    });
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}

/** Desfaz o acerto marcado. Sem linha é ok (idempotente). O último a agir vale (FR-021). */
export async function undoCoupleSettlement(input: unknown): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const target = await resolveSettlementTarget(userId, input);
    if (!target) return fail({ code: "NOT_FOUND" });

    await prisma.coupleSettlement.deleteMany({
      where: { coupleId: target.coupleId, month: toDbDate(target.month) },
    });
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}

/**
 * Dispensa a faixa do começo do mês para o usuário, o mês anterior ao atual e a aba. Dispensar de
 * novo é ok. A dispensa de uma pessoa não afeta a outra do casal (FR-025).
 */
export async function dismissMonthClosing(input: unknown): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = dismissInputSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, view } = parsed.data;

    const previousMonth = getPreviousPlanningMonth(toPlanningMonth(getToday(new Date())));
    if (month !== previousMonth) return fail({ code: "NOT_FOUND" });
    if (view === "couple" && !(await getCoupleContext(userId))) return fail({ code: "NOT_FOUND" });

    const monthDate = toDbDate(month);
    await prisma.closingDismissal.upsert({
      where: { userId_month_view: { userId, month: monthDate, view } },
      create: { userId, month: monthDate, view },
      update: {},
    });
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
}
