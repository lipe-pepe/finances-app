"use server";

import { revalidatePath } from "next/cache";
import {
  COUPLE_PLANNING_ROUTE,
  HOME_ROUTE,
  PLANNING_ROUTE,
} from "@/lib/app-routes";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { centsToDecimalString } from "@/lib/money";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { incomeStepSchema, type IncomeStepInput } from "@/features/couple-planning/schemas";

// Server Actions do planejamento do casal (feature 012, contracts/server-actions.md). Todas partem
// do usuário autenticado, resolvem o casal dele no servidor e nunca confiam em `userId` vindo do
// cliente sem conferir que é membro do casal. Salvar uma etapa substitui tudo (vale o último que
// salvar, research R3).

type MonthResult = ActionResult<{ month: string }>;

/** O mês que a tela mostrou ainda é o mês atual? (virada de mês com a tela aberta, R9) */
function isCurrentMonth(month: string): boolean {
  return month === getCurrentPlanningMonth(new Date());
}

/**
 * Salva a Receita das duas pessoas: apaga e recria as `incomes` do mês atual de cada membro, as
 * mesmas linhas do Planejamento individual (FR-016a), e carimba a etapa no planejamento do casal.
 */
export async function saveCoupleIncomes(input: IncomeStepInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = incomeStepSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, people } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    const couple = await getCoupleContext(userId);
    if (!couple) return fail({ code: "NOT_FOUND" });
    // Os dois userId têm de ser exatamente os dois membros do casal do usuário logado
    const sent = people.map((person) => person.userId);
    const isCouple =
      new Set(sent).size === 2 && sent.every((id) => couple.memberIds.includes(id));
    if (!isCouple) return fail({ code: "NOT_FOUND" });

    const monthDate = toDbDate(month);
    // createdAt crescente na ordem da tela: o Planejamento individual ordena por ele
    const base = Date.now();
    await prisma.$transaction(async (tx) => {
      for (const person of people) {
        await tx.income.deleteMany({ where: { userId: person.userId, month: monthDate } });
        if (person.incomes.length > 0) {
          await tx.income.createMany({
            data: person.incomes.map((income, index) => ({
              userId: person.userId,
              month: monthDate,
              name: income.name,
              amount: centsToDecimalString(income.amountCents),
              createdAt: new Date(base + index),
            })),
          });
        }
      }
      const incomeSavedAt = new Date();
      await tx.couplePlanning.upsert({
        where: { coupleId_month: { coupleId: couple.coupleId, month: monthDate } },
        create: { coupleId: couple.coupleId, month: monthDate, incomeSavedAt },
        update: { incomeSavedAt },
      });
    });

    // A renda é compartilhada com o Planejamento individual das duas pessoas e com a Home
    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(COUPLE_PLANNING_ROUTE, "layout");
    return ok({ month });
  });
}
