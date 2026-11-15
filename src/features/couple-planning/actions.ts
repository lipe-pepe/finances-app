"use server";

import { revalidatePath } from "next/cache";
import {
  COUPLE_PLANNING_ROUTE,
  HOME_ROUTE,
  PLANNING_ROUTE,
} from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import { getCoupleContext } from "@/features/couple-planning/queries";
import {
  confirmStepSchema,
  expensesStepSchema,
  incomeStepSchema,
  type ConfirmStepInput,
  type ExpensesStepInput,
  type IncomeStepInput,
} from "@/features/couple-planning/schemas";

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

/**
 * Salva os Gastos planejados do casal (essenciais, livres e metas): apaga e recria as listas do
 * planejamento do mês, na ordem da tela. Exige a Receita salva; não muda a confirmação e não mexe
 * no Planejamento individual nem no Controle (FR-016b).
 */
export async function saveCouplePlannedExpenses(input: ExpensesStepInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = expensesStepSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, essentials, free, goals } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    const couple = await getCoupleContext(userId);
    if (!couple) return fail({ code: "NOT_FOUND" });
    const monthDate = toDbDate(month);
    const planning = await prisma.couplePlanning.findUnique({
      where: { coupleId_month: { coupleId: couple.coupleId, month: monthDate } },
      select: { id: true, incomeSavedAt: true },
    });
    if (!planning?.incomeSavedAt) return fail({ code: "NOT_FOUND" });

    // Toda categoria informada precisa existir (a lista é global)
    const categoryIds = [
      ...new Set(
        [...essentials, ...free, ...goals]
          .map((item) => item.categoryId)
          .filter((id): id is string => id !== null),
      ),
    ];
    if (categoryIds.length > 0) {
      const found = await prisma.category.count({ where: { id: { in: categoryIds } } });
      if (found !== categoryIds.length) return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }

    await prisma.$transaction(async (tx) => {
      await tx.coupleExpense.deleteMany({ where: { couplePlanningId: planning.id } });
      await tx.coupleGoal.deleteMany({ where: { couplePlanningId: planning.id } });
      const expenseRows = [
        ...essentials.map((item, position) => ({ item, position, group: "essentials" as const })),
        ...free.map((item, position) => ({ item, position, group: "free" as const })),
      ];
      if (expenseRows.length > 0) {
        await tx.coupleExpense.createMany({
          data: expenseRows.map(({ item, position, group }) => ({
            couplePlanningId: planning.id,
            group,
            name: item.name,
            amount: centsToDecimalString(item.amountCents),
            categoryId: item.categoryId,
            position,
          })),
        });
      }
      if (goals.length > 0) {
        await tx.coupleGoal.createMany({
          data: goals.map((item, position) => ({
            couplePlanningId: planning.id,
            name: item.name,
            amount: centsToDecimalString(item.amountCents),
            categoryId: item.categoryId,
            position,
          })),
        });
      }
      await tx.couplePlanning.update({
        where: { id: planning.id },
        data: { expensesSavedAt: new Date() },
      });
    });

    // Só a Home e o fluxo do casal: o Planejamento individual e o Controle não mudam (FR-016b)
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(COUPLE_PLANNING_ROUTE, "layout");
    return ok({ month });
  });
}

/**
 * Confirma o planejamento do casal (as duas etapas precisam estar salvas). O carimbo só é gravado
 * na primeira confirmação e nunca volta a nulo; confirmar de novo não muda nada.
 */
export async function confirmCouplePlanning(input: ConfirmStepInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = confirmStepSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    const couple = await getCoupleContext(userId);
    if (!couple) return fail({ code: "NOT_FOUND" });
    const planning = await prisma.couplePlanning.findUnique({
      where: { coupleId_month: { coupleId: couple.coupleId, month: toDbDate(month) } },
      select: { id: true, incomeSavedAt: true, expensesSavedAt: true },
    });
    if (!planning?.incomeSavedAt || !planning.expensesSavedAt) return fail({ code: "NOT_FOUND" });

    await prisma.couplePlanning.updateMany({
      where: { id: planning.id, confirmedAt: null },
      data: { confirmedAt: new Date() },
    });

    // A aba Casal da Home passa a mostrar "Acessar planejamento"
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(COUPLE_PLANNING_ROUTE, "layout");
    return ok({ month });
  });
}
