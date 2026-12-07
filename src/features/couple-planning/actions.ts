"use server";

import { revalidatePath } from "next/cache";
import {
  COUPLE_CONTROL_ROUTE,
  COUPLE_PLANNING_ROUTE,
  HOME_ROUTE,
  PLANNING_ROUTE,
  LISTS_ROUTE,
} from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { isUniqueViolation } from "@/lib/prisma-errors";
import type { Prisma } from "@/generated/prisma/client";
import { authenticatedAction } from "@/lib/server-action";
import {
  isCurrentMonth,
  resolveConfirmedPlanning,
  revalidateCouplePlanPage,
} from "@/features/couple-planning/planning-access";
import { getCoupleContext } from "@/features/couple-planning/queries";
import {
  confirmStepSchema,
  couplePlannedItemCreateSchema,
  couplePlannedItemDeleteSchema,
  couplePlannedItemUpdateSchema,
  expensesStepSchema,
  incomeStepSchema,
  type ConfirmStepInput,
  type CouplePlannedItemCreateInput,
  type CouplePlannedItemDeleteInput,
  type CouplePlannedItemUpdateInput,
  type ExpensesStepInput,
  type IncomeStepInput,
} from "@/features/couple-planning/schemas";

// Server Actions do planejamento do casal (feature 012, contracts/server-actions.md). Todas partem
// do usuário autenticado, resolvem o casal dele no servidor e nunca confiam em `userId` vindo do
// cliente sem conferir que é membro do casal. Salvar uma etapa substitui tudo (vale o último que
// salvar, research R3).

type MonthResult = ActionResult<{ month: string }>;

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
    // Confirmado, o fluxo fecha: a edição passa pela página livre do casal (feature 015, FR-015b)
    const existing = await prisma.couplePlanning.findUnique({
      where: { coupleId_month: { coupleId: couple.coupleId, month: monthDate } },
      select: { confirmedAt: true },
    });
    if (existing?.confirmedAt) return fail({ code: "ALREADY_CONFIRMED" });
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
    // Os limites do Controle do casal vêm do planejado (feature 016)
    revalidatePath(COUPLE_CONTROL_ROUTE, "page");
    return ok({ month });
  });
}

/**
 * Salva os Gastos planejados do casal (essenciais, livres e metas): apaga e recria as listas do
 * planejamento do mês, na ordem da tela. Exige a Receita salva e o mês ainda não confirmado; não
 * muda a confirmação. A parte de cada pessoa aparece no Planejamento individual como "Gastos do
 * Casal", calculada na leitura (feature 015, FR-018).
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
      select: { id: true, incomeSavedAt: true, confirmedAt: true },
    });
    if (!planning?.incomeSavedAt) return fail({ code: "NOT_FOUND" });
    // Confirmado, o fluxo fecha: a edição passa pela página livre do casal (feature 015, FR-015b)
    if (planning.confirmedAt) return fail({ code: "ALREADY_CONFIRMED" });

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

    // Itens de origem: do casal e do tipo do grupo (features 021 e 023, research R3)
    const origins = [
      [essentials, "pending"],
      [free, "wish"],
      [goals, "goal"],
    ] as const;
    for (const [items, kind] of origins) {
      const ids = items.map((item) => item.listItemId).filter((id): id is string => Boolean(id));
      if (ids.length === 0) continue;
      const owned = await prisma.coupleListItem.count({
        where: { id: { in: ids }, coupleId: couple.coupleId, kind },
      });
      if (owned !== ids.length) return fail({ code: "LIST_ITEM_NOT_FOUND" });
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
            coupleListItemId: item.listItemId ?? null,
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
            coupleListItemId: item.listItemId ?? null,
            listItemTotal: item.listItemTotalCents
              ? centsToDecimalString(item.listItemTotalCents)
              : null,
          })),
        });
      }
      await tx.couplePlanning.update({
        where: { id: planning.id },
        data: { expensesSavedAt: new Date() },
      });
    });

    // A Home, o fluxo do casal e o Planejamento (o item "Gastos do Casal" muda, feature 015)
    revalidatePath(PLANNING_ROUTE, "page");
    revalidatePath(HOME_ROUTE, "page");
    revalidatePath(COUPLE_PLANNING_ROUTE, "layout");
    // Os limites do Controle do casal vêm do planejado (feature 016)
    revalidatePath(COUPLE_CONTROL_ROUTE, "page");
    // O selo "No planejamento deste mês" das listas (features 021 e 023)
    revalidatePath(LISTS_ROUTE, "page");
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
    // Os limites do Controle do casal vêm do planejado (feature 016)
    revalidatePath(COUPLE_CONTROL_ROUTE, "page");
    return ok({ month });
  });
}

/** Cria um gasto essencial, livre ou uma meta, no fim do grupo (`position` = maior + 1). */
export async function createCouplePlannedItem(
  input: CouplePlannedItemCreateInput,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = couplePlannedItemCreateSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, group, name, amountCents, categoryId, listItemId } = parsed.data;
    const resolved = await resolveConfirmedPlanning(userId, month);
    if ("error" in resolved) return resolved.error;
    const couplePlanningId = resolved.planningId;

    if (categoryId !== null) {
      const found = await prisma.category.count({ where: { id: categoryId } });
      if (found === 0) return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);
    }
    const amount = centsToDecimalString(amountCents);

    let id: string;
    if (group === "goals") {
      // Meta vinda da lista do casal (feature 023): fotografa o valor total do item
      let origin: { coupleListItemId: string; listItemTotal: Prisma.Decimal } | null = null;
      if (listItemId) {
        const couple = await getCoupleContext(userId);
        const source = couple
          ? await prisma.coupleListItem.findFirst({
              where: { id: listItemId, coupleId: couple.coupleId, kind: "goal" },
              select: { amount: true },
            })
          : null;
        if (!source) return fail({ code: "LIST_ITEM_NOT_FOUND" });
        origin = { coupleListItemId: listItemId, listItemTotal: source.amount };
      }
      const last = await prisma.coupleGoal.aggregate({ where: { couplePlanningId }, _max: { position: true } });
      try {
        const created = await prisma.coupleGoal.create({
          data: {
            couplePlanningId,
            name,
            amount,
            categoryId,
            position: (last._max.position ?? -1) + 1,
            ...origin,
          },
          select: { id: true },
        });
        id = created.id;
      } catch (error) {
        if (isUniqueViolation(error)) return fail({ code: "LIST_ITEM_ALREADY_PLANNED" });
        throw error;
      }
      // O selo "No planejamento deste mês" da lista
      revalidatePath(LISTS_ROUTE, "page");
    } else {
      // Categoria obrigatória fora das metas: já garantida pelo schema
      const last = await prisma.coupleExpense.aggregate({
        where: { couplePlanningId, group },
        _max: { position: true },
      });
      const created = await prisma.coupleExpense.create({
        data: {
          couplePlanningId,
          group,
          name,
          amount,
          categoryId: categoryId as string,
          position: (last._max.position ?? -1) + 1,
        },
        select: { id: true },
      });
      id = created.id;
    }

    revalidateCouplePlanPage();
    return ok({ id });
  });
}

/** Muda nome e valor de um item. O `id` precisa ser do planejamento do casal do usuário. */
export async function updateCouplePlannedItem(
  input: CouplePlannedItemUpdateInput,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = couplePlannedItemUpdateSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, group, id, name, amountCents } = parsed.data;
    const resolved = await resolveConfirmedPlanning(userId, month);
    if ("error" in resolved) return resolved.error;
    const couplePlanningId = resolved.planningId;
    const data = { name, amount: centsToDecimalString(amountCents) };

    // `updateMany` com o planejamento no filtro faz a conferência do dono na mesma consulta
    const { count } =
      group === "goals"
        ? await prisma.coupleGoal.updateMany({ where: { id, couplePlanningId }, data })
        : await prisma.coupleExpense.updateMany({ where: { id, couplePlanningId, group }, data });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateCouplePlanPage();
    // Mudar ou apagar o item muda o selo do item de origem (features 021 e 023)
    revalidatePath(LISTS_ROUTE, "page");
    return ok({ id });
  });
}

/** Apaga um item, com a mesma conferência de dono. */
export async function deleteCouplePlannedItem(input: CouplePlannedItemDeleteInput): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = couplePlannedItemDeleteSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { month, group, id } = parsed.data;
    const resolved = await resolveConfirmedPlanning(userId, month);
    if ("error" in resolved) return resolved.error;
    const couplePlanningId = resolved.planningId;

    const { count } =
      group === "goals"
        ? await prisma.coupleGoal.deleteMany({ where: { id, couplePlanningId } })
        : await prisma.coupleExpense.deleteMany({ where: { id, couplePlanningId, group } });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateCouplePlanPage();
    // Mudar ou apagar o item muda o selo do item de origem (features 021 e 023)
    revalidatePath(LISTS_ROUTE, "page");
    return ok();
  });
}
