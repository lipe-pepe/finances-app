"use server";

import { revalidatePath } from "next/cache";
import { HOME_ROUTE, PERSONAL_PLANNING_ROUTE, PLANNING_ROUTE, LISTS_ROUTE } from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE } from "@/lib/category";
import { CONTROL_ROUTE } from "@/lib/app-routes";
import { centsToDecimalString, decimalToCents } from "@/lib/money";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import { getCoupleContext } from "@/features/couple-planning/queries";
import {
  confirmPersonalPlanningSchema,
  personalExpensesStepSchema,
  personalIncomeStepSchema,
  type ConfirmPersonalPlanningInput,
  type PersonalExpensesStepInput,
  type PersonalIncomeStepInput,
} from "@/features/personal-planning/schemas";

// Server Actions do planejamento individual (feature 015, contracts/server-actions.md). Todas
// partem do usuário autenticado: o cliente nunca envia `userId`.

type MonthResult = ActionResult<{ month: string }>;

/** O mês que a tela mostrou ainda é o mês atual? (virada de mês com a tela aberta) */
function isCurrentMonth(month: string): boolean {
  return month === getCurrentPlanningMonth(new Date());
}

/**
 * Regras comuns de salvar uma etapa do fluxo individual, na ordem do contrato: mês atual, sem
 * casal formado (HAS_COUPLE) e mês ainda não confirmado (ALREADY_CONFIRMED). Devolve o erro, ou
 * null quando a etapa pode ser salva.
 */
async function checkStepAccess(userId: string, month: string, monthDate: Date) {
  if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" } as const);
  if (await getCoupleContext(userId)) return fail({ code: "HAS_COUPLE" } as const);
  const planning = await prisma.personalPlanning.findUnique({
    where: { userId_month: { userId, month: monthDate } },
    select: { confirmedAt: true },
  });
  if (planning?.confirmedAt) return fail({ code: "ALREADY_CONFIRMED" } as const);
  return null;
}

/**
 * Salva a Receita (etapa 1): apaga e recria os ganhos do mês na ordem da tela, grava a divisão
 * (Momento Presente e Livre) e carimba a etapa. Tudo numa transação.
 */
export async function savePersonalIncome(input: PersonalIncomeStepInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = personalIncomeStepSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, incomes, presentPercentage, freePercentage } = parsed.data;
    const monthDate = toDbDate(month);
    const denied = await checkStepAccess(userId, month, monthDate);
    if (denied) return denied;

    // createdAt crescente na ordem da tela: o Planejamento ordena os ganhos por ele
    const base = Date.now();
    await prisma.$transaction(async (tx) => {
      await tx.income.deleteMany({ where: { userId, month: monthDate } });
      await tx.income.createMany({
        data: incomes.map((income, index) => ({
          userId,
          month: monthDate,
          name: income.name,
          amount: centsToDecimalString(income.amountCents),
          createdAt: new Date(base + index),
        })),
      });
      const split = { essentialPercentage: presentPercentage, freePercentage };
      await tx.allocation.upsert({
        where: { userId_month: { userId, month: monthDate } },
        create: { userId, month: monthDate, ...split },
        update: split,
      });
      const incomeSavedAt = new Date();
      await tx.personalPlanning.upsert({
        where: { userId_month: { userId, month: monthDate } },
        create: { userId, month: monthDate, incomeSavedAt },
        update: { incomeSavedAt },
      });
    });

    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(PERSONAL_PLANNING_ROUTE, "layout");
    return ok({ month });
  });
}

/**
 * Salva os Gastos planejados (etapa 2): apaga e recria os gastos (com a parte) e as metas do mês,
 * na ordem da tela, e carimba a etapa. Exige a Receita salva.
 */
export async function savePersonalPlannedExpenses(input: PersonalExpensesStepInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = personalExpensesStepSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, essentials, free, goals } = parsed.data;
    const monthDate = toDbDate(month);
    const denied = await checkStepAccess(userId, month, monthDate);
    if (denied) return denied;

    const planning = await prisma.personalPlanning.findUnique({
      where: { userId_month: { userId, month: monthDate } },
      select: { incomeSavedAt: true },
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

    // Itens de origem: do usuário e do tipo do grupo (features 021 e 023, research R3)
    const origins = [
      [essentials, "pending"],
      [free, "wish"],
      [goals, "goal"],
    ] as const;
    for (const [items, kind] of origins) {
      const ids = items.map((item) => item.listItemId).filter((id): id is string => Boolean(id));
      if (ids.length === 0) continue;
      const owned = await prisma.listItem.count({ where: { id: { in: ids }, userId, kind } });
      if (owned !== ids.length) return fail({ code: "LIST_ITEM_NOT_FOUND" });
    }

    const base = Date.now();
    await prisma.$transaction(async (tx) => {
      await tx.expense.deleteMany({ where: { userId, month: monthDate } });
      await tx.goal.deleteMany({ where: { userId, month: monthDate } });
      const expenseRows = [
        ...essentials.map((item) => ({ item, part: "essentials" as const })),
        ...free.map((item) => ({ item, part: "free" as const })),
      ];
      if (expenseRows.length > 0) {
        await tx.expense.createMany({
          data: expenseRows.map(({ item, part }, index) => ({
            userId,
            month: monthDate,
            name: item.name,
            amount: centsToDecimalString(item.amountCents),
            categoryId: item.categoryId,
            part,
            listItemId: item.listItemId ?? null,
            createdAt: new Date(base + index),
          })),
        });
      }
      if (goals.length > 0) {
        await tx.goal.createMany({
          data: goals.map((item, index) => ({
            userId,
            month: monthDate,
            name: item.name,
            amount: centsToDecimalString(item.amountCents),
            categoryId: item.categoryId,
            listItemId: item.listItemId ?? null,
            listItemTotal: item.listItemTotalCents
              ? centsToDecimalString(item.listItemTotalCents)
              : null,
            createdAt: new Date(base + index),
          })),
        });
      }
      await tx.personalPlanning.update({
        where: { userId_month: { userId, month: monthDate } },
        data: { expensesSavedAt: new Date() },
      });
    });

    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(CONTROL_ROUTE, "page");
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(PERSONAL_PLANNING_ROUTE, "layout");
    // O selo "No planejamento deste mês" das listas (features 021 e 023)
    revalidatePath(LISTS_ROUTE, "page");
    return ok({ month });
  });
}

/**
 * Confirma o planejamento individual do mês atual. Vale para o fluxo e para o botão da página
 * Planejamento (FR-004a), com ou sem casal. Exige renda maior que zero no banco. A confirmação é
 * gravada só na primeira vez (idempotente) e os carimbos de etapa nulos recebem a data de agora.
 */
export async function confirmPersonalPlanning(input: ConfirmPersonalPlanningInput): Promise<MonthResult> {
  return authenticatedAction(async (userId) => {
    const parsed = confirmPersonalPlanningSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    const monthDate = toDbDate(month);
    const incomes = await prisma.income.findMany({
      where: { userId, month: monthDate },
      select: { amount: true },
    });
    const revenueCents = incomes.reduce((total, row) => total + decimalToCents(row.amount), 0);
    if (revenueCents <= 0) return fail({ code: "INCOME_REQUIRED" });

    await prisma.$transaction(async (tx) => {
      const now = new Date();
      await tx.personalPlanning.upsert({
        where: { userId_month: { userId, month: monthDate } },
        create: { userId, month: monthDate, incomeSavedAt: now, expensesSavedAt: now, confirmedAt: now },
        update: {},
      });
      // Só preenche o que está nulo: nem a confirmação nem os carimbos antigos mudam
      await tx.personalPlanning.updateMany({
        where: { userId, month: monthDate, incomeSavedAt: null },
        data: { incomeSavedAt: now },
      });
      await tx.personalPlanning.updateMany({
        where: { userId, month: monthDate, expensesSavedAt: null },
        data: { expensesSavedAt: now },
      });
      await tx.personalPlanning.updateMany({
        where: { userId, month: monthDate, confirmedAt: null },
        data: { confirmedAt: now },
      });
    });

    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(PERSONAL_PLANNING_ROUTE, "layout");
    return ok({ month });
  });
}
