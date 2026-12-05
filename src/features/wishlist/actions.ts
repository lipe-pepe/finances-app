"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  CONTROL_ROUTE,
  COUPLE_PLANNING_ROUTE,
  COUPLE_PLAN_PAGE_ROUTE,
  HOME_ROUTE,
  PERSONAL_PLANNING_ROUTE,
  PLANNING_ROUTE,
  WISHLIST_ROUTE,
} from "@/lib/app-routes";
import { fail, fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { toDbDate } from "@/lib/calendar";
import { MISSING_CATEGORY_MESSAGE, categoryExists } from "@/lib/category";
import { centsToDecimalString } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import {
  isCurrentMonth,
  resolveConfirmedPlanning,
  revalidateCouplePlanPage,
} from "@/features/couple-planning/planning-access";
import { getCoupleContext } from "@/features/couple-planning/queries";
import {
  addWishToPlanningSchema,
  createWishSchema,
  createWishUpdateSchema,
  wishDeleteSchema,
  type AddWishToPlanningInput,
  type WishDeleteInput,
  type WishInput,
  type WishUpdateInput,
  type WishScope,
} from "@/features/wishlist/schemas";

// Server Actions da lista de desejos (feature 021, contracts/server-actions.md). O dono é sempre
// resolvido no servidor: o usuário autenticado (individual) ou o casal dele (getCoupleContext).
// O RLS das tabelas só libera leitura; toda escrita passa por aqui.

const NOT_PAIRED_MESSAGE = "couple.errors.notPaired";

/** Dono do desejo no filtro do Prisma; `null` quando o escopo é o casal e não há casal ativo. */
async function resolveOwner(
  userId: string,
  scope: WishScope,
): Promise<{ scope: "individual"; userId: string } | { scope: "couple"; coupleId: string } | null> {
  if (scope === "individual") return { scope, userId };
  const couple = await getCoupleContext(userId);
  return couple ? { scope, coupleId: couple.coupleId } : null;
}

/** A lista e os seletores das quatro telas de planejamento mostram os desejos (research R13). */
function revalidateWishLists(): void {
  revalidatePath(WISHLIST_ROUTE, "page");
  revalidatePath(PLANNING_ROUTE, "page");
  revalidatePath(COUPLE_PLAN_PAGE_ROUTE, "page");
  revalidatePath(PERSONAL_PLANNING_ROUTE, "layout");
  revalidatePath(COUPLE_PLANNING_ROUTE, "layout");
}

/** Violação do índice único parcial (o desejo já está no planejamento do mês). */
function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Cadastra um desejo na lista individual ou na do casal. */
export async function createWish(
  input: WithLocale<WishInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = createWishSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { scope, name, amount, categoryId, url } = parsed.data;
    const owner = await resolveOwner(userId, scope);
    if (!owner) return fieldError("scope", NOT_PAIRED_MESSAGE);
    if (!(await categoryExists(categoryId))) return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);

    const data = { name, amount: centsToDecimalString(amount), categoryId, url: url ?? null };
    const created =
      owner.scope === "individual"
        ? await prisma.wish.create({ data: { ...data, userId }, select: { id: true } })
        : await prisma.coupleWish.create({
            data: { ...data, coupleId: owner.coupleId, createdBy: userId },
            select: { id: true },
          });

    revalidateWishLists();
    return ok({ id: created.id });
  });
}

/** Edita nome, valor, categoria e link. Não muda os gastos já criados a partir do desejo (FR-026). */
export async function updateWish(
  input: WithLocale<WishUpdateInput>,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = createWishUpdateSchema(inputLocale(input)).safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { scope, id, name, amount, categoryId, url } = parsed.data;
    const owner = await resolveOwner(userId, scope);
    if (!owner) return fieldError("scope", NOT_PAIRED_MESSAGE);
    if (!(await categoryExists(categoryId))) return fieldError("categoryId", MISSING_CATEGORY_MESSAGE);

    // O dono no filtro: desejo de outra pessoa, de outro casal ou já excluído → 0 linhas
    const data = { name, amount: centsToDecimalString(amount), categoryId, url: url ?? null };
    const { count } =
      owner.scope === "individual"
        ? await prisma.wish.updateMany({ where: { id, userId }, data })
        : await prisma.coupleWish.updateMany({ where: { id, coupleId: owner.coupleId }, data });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateWishLists();
    return ok({ id });
  });
}

/** Exclui um desejo; os gastos criados a partir dele ficam, com a origem nula (FK SET NULL). */
export async function deleteWish(input: WishDeleteInput): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = wishDeleteSchema.safeParse(input);
    if (!parsed.success) return fail({ code: "NOT_FOUND" });
    const { scope, id } = parsed.data;
    const owner = await resolveOwner(userId, scope);
    if (!owner) return fieldError("scope", NOT_PAIRED_MESSAGE);

    const { count } =
      owner.scope === "individual"
        ? await prisma.wish.deleteMany({ where: { id, userId } })
        : await prisma.coupleWish.deleteMany({ where: { id, coupleId: owner.coupleId } });
    if (count === 0) return fail({ code: "NOT_FOUND" });

    revalidateWishLists();
    return ok();
  });
}

/**
 * Cria, no planejamento do mês atual, um gasto livre com o nome, o valor e a categoria do desejo
 * (feature 022, FR-024) (telas `/planning` e `/planning/couple`, research R8). O desejo continua na lista. O índice
 * único parcial impede o mesmo desejo duas vezes no mês, inclusive na corrida do casal (FR-034).
 */
export async function addWishToPlanning(
  input: AddWishToPlanningInput,
): Promise<ActionResult<{ id: string }>> {
  return authenticatedAction(async (userId) => {
    const parsed = addWishToPlanningSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const { scope, wishId, month } = parsed.data;
    if (!isCurrentMonth(month)) return fail({ code: "MONTH_CHANGED" });

    if (scope === "individual") {
      const wish = await prisma.wish.findFirst({
        where: { id: wishId, userId },
        select: { name: true, amount: true, categoryId: true },
      });
      if (!wish) return fail({ code: "NOT_FOUND" });

      let id: string;
      try {
        const created = await prisma.expense.create({
          data: {
            userId,
            month: toDbDate(month),
            part: "free",
            name: wish.name,
            amount: wish.amount,
            categoryId: wish.categoryId,
            wishId,
          },
          select: { id: true },
        });
        id = created.id;
      } catch (error) {
        if (isUniqueViolation(error)) return fail({ code: "WISH_ALREADY_PLANNED" });
        throw error;
      }

      // Os mesmos lugares de createExpense, mais a lista (selo do mês)
      revalidatePath(PLANNING_ROUTE, "page");
      revalidatePath(CONTROL_ROUTE, "page");
      revalidatePath(HOME_ROUTE, "page");
      revalidatePath(WISHLIST_ROUTE, "page");
      return ok({ id });
    }

    const resolved = await resolveConfirmedPlanning(userId, month);
    if ("error" in resolved) return resolved.error;
    const couplePlanningId = resolved.planningId;
    // O casal do usuário existe (resolveConfirmedPlanning já conferiu); o desejo precisa ser dele
    const couple = await getCoupleContext(userId);
    const wish = couple
      ? await prisma.coupleWish.findFirst({
          where: { id: wishId, coupleId: couple.coupleId },
          select: { name: true, amount: true, categoryId: true },
        })
      : null;
    if (!wish) return fail({ code: "NOT_FOUND" });

    let id: string;
    try {
      const last = await prisma.coupleExpense.aggregate({
        where: { couplePlanningId, group: "free" },
        _max: { position: true },
      });
      const created = await prisma.coupleExpense.create({
        data: {
          couplePlanningId,
          group: "free",
          name: wish.name,
          amount: wish.amount,
          categoryId: wish.categoryId,
          position: (last._max.position ?? -1) + 1,
          coupleWishId: wishId,
        },
        select: { id: true },
      });
      id = created.id;
    } catch (error) {
      if (isUniqueViolation(error)) return fail({ code: "WISH_ALREADY_PLANNED" });
      throw error;
    }

    revalidateCouplePlanPage();
    revalidatePath(WISHLIST_ROUTE, "page");
    return ok({ id });
  });
}
