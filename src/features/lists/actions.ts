"use server";

import { revalidatePath } from "next/cache";
import {
  CONTROL_ROUTE,
  COUPLE_PLANNING_ROUTE,
  COUPLE_PLAN_PAGE_ROUTE,
  HOME_ROUTE,
  PERSONAL_PLANNING_ROUTE,
  PLANNING_ROUTE,
  LISTS_ROUTE,
} from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { authenticatedAction } from "@/lib/server-action";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import {
  isCurrentMonth,
  resolveConfirmedPlanning,
  revalidateCouplePlanPage,
} from "@/features/couple-planning/planning-access";
import { getCoupleContext } from "@/features/couple-planning/queries";
import {
  addListItemToPlanningSchema,
  createListItemSchema,
  createListItemUpdateSchema,
  listItemDeleteSchema,
  listKindSchema,
  type AddListItemToPlanningInput,
  type ListItemDeleteInput,
  type ListItemInput,
  type ListItemUpdateInput,
  type ListScope,
} from "@/features/lists/schemas";

// Server Actions das listas (features 021 e 023, contracts/server-actions.md). O dono é sempre
// resolvido no servidor: o usuário autenticado (individual) ou o casal dele (getCoupleContext).
// O RLS das tabelas só libera leitura; toda escrita passa por aqui.

const NOT_PAIRED_MESSAGE = "couple.errors.notPaired";

/** Dono do item no filtro do Prisma; `null` quando o escopo é o casal e não há casal ativo. */
async function resolveOwner(
  userId: string,
  scope: ListScope,
): Promise<{ scope: "individual"; userId: string } | { scope: "couple"; coupleId: string } | null> {
  if (scope === "individual") return { scope, userId };
  const couple = await getCoupleContext(userId);
  return couple ? { scope, coupleId: couple.coupleId } : null;
}

/** A página Listas e os seletores das quatro telas de planejamento mostram os itens. */
function revalidateLists(): void {
  revalidatePath(LISTS_ROUTE, "page");
  revalidatePath(PLANNING_ROUTE, "page");
  revalidatePath(COUPLE_PLAN_PAGE_ROUTE, "page");
  revalidatePath(PERSONAL_PLANNING_ROUTE, "layout");
  revalidatePath(COUPLE_PLANNING_ROUTE, "layout");
}

/** Cadastra um item numa das listas individuais ou do casal. */
export async function createListItem(
  input: WithLocale<ListItemInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const kind = listKindSchema.safeParse(input.kind);
    if (!kind.success) return validationError(kind.error);
    const parsed = createListItemSchema(inputLocale(input), kind.data).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { scope, name, amount, categoryId, url } = parsed.data;
    const owner = await resolveOwner(userId, scope);
    if (!owner) return fieldError("scope", NOT_PAIRED_MESSAGE);
    if (categoryId && !(await categoryExists(categoryId))) return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);

    const data = {
      kind: kind.data,
      name,
      amount: centsToDecimalString(amount),
      categoryId,
      url: url ?? null,
    };
    const created =
      owner.scope === "individual"
        ? await prisma.listItem.create({ data: { ...data, userId }, select: { id: true } })
        : await prisma.coupleListItem.create({
            data: { ...data, coupleId: owner.coupleId, createdBy: userId },
            select: { id: true },
          });

    revalidateLists();
    return ok({ id: created.id });
  });
}

/** Edita nome, valor, categoria e link. Não muda gastos, metas nem o "Total". */
export async function updateListItem(
  input: WithLocale<ListItemUpdateInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const kind = listKindSchema.safeParse(input.kind);
    if (!kind.success) return validationError(kind.error);
    const parsed = createListItemUpdateSchema(inputLocale(input), kind.data).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { scope, id, name, amount, categoryId, url } = parsed.data;
    const owner = await resolveOwner(userId, scope);
    if (!owner) return fieldError("scope", NOT_PAIRED_MESSAGE);
    if (categoryId && !(await categoryExists(categoryId))) return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);

    // Dono e tipo no filtro: item alheio, de outra lista ou já excluído → 0 linhas
    const data = { name, amount: centsToDecimalString(amount), categoryId, url: url ?? null };
    const { count } =
      owner.scope === "individual"
        ? await prisma.listItem.updateMany({ where: { id, userId, kind: kind.data }, data })
        : await prisma.coupleListItem.updateMany({ where: { id, coupleId: owner.coupleId, kind: kind.data }, data });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateLists();
    return ok({ id });
  });
}

/** Exclui um item; gastos e metas criados a partir dele ficam, com a origem nula (FK SET NULL). */
export async function deleteListItem(input: ListItemDeleteInput): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = listItemDeleteSchema.safeParse(input);
    if (!parsed.success) return fail({ code: "NOT_FOUND" });
    const { scope, id } = parsed.data;
    const owner = await resolveOwner(userId, scope);
    if (!owner) return fieldError("scope", NOT_PAIRED_MESSAGE);

    const { count } =
      owner.scope === "individual"
        ? await prisma.listItem.deleteMany({ where: { id, userId } })
        : await prisma.coupleListItem.deleteMany({ where: { id, coupleId: owner.coupleId } });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateLists();
    return ok();
  });
}

/** Só pendências e desejos viram gasto na hora; metas passam pelo formulário (FR-017). */
const EXPENSE_KINDS: ("pending" | "wish")[] = ["pending", "wish"];
const SOURCE_SELECT = { kind: true, name: true, amount: true, categoryId: true } as const;

/**
 * Cria, no planejamento do mês atual, um gasto com o nome, o valor e a categoria do item (telas
 * `/planning` e `/planning/couple`): pendência vira gasto essencial e desejo vira gasto livre. O
 * item continua na lista. O índice único parcial impede o mesmo item duas vezes no mês.
 */
export async function addListItemToPlanning(
  input: AddListItemToPlanningInput,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = addListItemToPlanningSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { scope, listItemId, month } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    if (scope === "individual") {
      const item = await prisma.listItem.findFirst({
        where: { id: listItemId, userId, kind: { in: EXPENSE_KINDS } },
        select: SOURCE_SELECT,
      });
      // O CHECK do banco garante a categoria em pendências e desejos
      if (!item?.categoryId) return fail({ code: "LIST_ITEM_NOT_FOUND" });

      let id: string;
      try {
        const created = await prisma.expense.create({
          data: {
            userId,
            month: toDbDate(month),
            part: item.kind === "pending" ? "essentials" : "free",
            name: item.name,
            amount: item.amount,
            categoryId: item.categoryId,
            listItemId,
          },
          select: { id: true },
        });
        id = created.id;
      } catch (error) {
        if (isUniqueViolation(error)) return fail({ code: "LIST_ITEM_ALREADY_PLANNED" });
        throw error;
      }

      // Os mesmos lugares de createExpense, mais a lista (selo do mês)
      revalidatePath(PLANNING_ROUTE, "page");
      revalidatePath(CONTROL_ROUTE, "page");
      revalidatePath(HOME_ROUTE, "page");
      revalidatePath(LISTS_ROUTE, "page");
      return ok({ id });
    }

    const resolved = await resolveConfirmedPlanning(userId, month);
    if ("error" in resolved) return resolved.error;
    const couplePlanningId = resolved.planningId;
    // O casal do usuário existe (resolveConfirmedPlanning já conferiu); o item precisa ser dele
    const couple = await getCoupleContext(userId);
    const item = couple
      ? await prisma.coupleListItem.findFirst({
          where: { id: listItemId, coupleId: couple.coupleId, kind: { in: EXPENSE_KINDS } },
          select: SOURCE_SELECT,
        })
      : null;
    if (!item?.categoryId) return fail({ code: "LIST_ITEM_NOT_FOUND" });
    const group = item.kind === "pending" ? "essentials" : "free";

    let id: string;
    try {
      const last = await prisma.coupleExpense.aggregate({
        where: { couplePlanningId, group },
        _max: { position: true },
      });
      const created = await prisma.coupleExpense.create({
        data: {
          couplePlanningId,
          group,
          name: item.name,
          amount: item.amount,
          categoryId: item.categoryId,
          position: (last._max.position ?? -1) + 1,
          coupleListItemId: listItemId,
        },
        select: { id: true },
      });
      id = created.id;
    } catch (error) {
      if (isUniqueViolation(error)) return fail({ code: "LIST_ITEM_ALREADY_PLANNED" });
      throw error;
    }

    revalidateCouplePlanPage();
    revalidatePath(LISTS_ROUTE, "page");
    return ok({ id });
  });
}
