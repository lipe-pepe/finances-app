import "server-only";
import { cache } from "react";
import { getAuthEmail } from "@/features/couple/auth-email";
import { getAvatarSignedUrl } from "@/features/profile/avatar-storage";
import { toDbDate } from "@/lib/calendar";
import { decimalToCents } from "@/lib/money";
import { getCategoryOptions, type CategoryOption } from "@/features/planning/queries";
import type { CouplePlanningStepState } from "@/lib/couple-planning-step";
import { getDisplayName, getInitials } from "@/lib/initials";
import { getPreviousPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Consultas do planejamento do casal (feature 012). Todas partem do `userId` autenticado:
// resolvem o casal dele e só então leem os dados dos dois membros (Princípio V).

/** Casal do usuário e a ordem de divisão: quem convidou é o `first`, quem aceitou é o `second`. */
export type CoupleContext = {
  coupleId: string;
  /** [convidou, aceitou] (research R7) */
  memberIds: [string, string];
};

/** Pessoa do casal na tela do planejamento. */
export type CouplePlanningPerson = {
  userId: string;
  /** Primeiro nome, ou o email quando o perfil não tem nome */
  firstName: string;
  initials: string;
  avatarUrl: string | null;
  isMe: boolean;
  /** 1 = quem convidou, 2 = quem aceitou (ordem do cálculo da divisão) */
  splitOrder: 1 | 2;
};

export type CouplePlanningState = CouplePlanningStepState & {
  /** Mês planejado, "YYYY-MM-01" */
  month: string;
  previousMonth: string;
};

export type CouplePlanningStatus = { month: string; confirmed: boolean };

/**
 * Casal do usuário, ou null sem casal. A ordem convidou/aceitou vem do convite `accepted` entre
 * os dois membros; sem esse convite (dados antigos), vale a ordem de entrada e depois o id.
 */
export const getCoupleContext = cache(async (userId: string): Promise<CoupleContext | null> => {
  const membership = await prisma.coupleMember.findUnique({
    where: { userId },
    select: {
      coupleId: true,
      couple: { select: { members: { select: { userId: true, joinedAt: true } } } },
    },
  });
  const members = membership?.couple.members;
  if (!membership || !members || members.length !== 2) return null;

  const ids = members.map((member) => member.userId);
  const invite = await prisma.partnerInvite.findFirst({
    where: { status: "accepted", inviterId: { in: ids }, acceptedBy: { in: ids } },
    orderBy: { acceptedAt: "desc" },
    select: { inviterId: true, acceptedBy: true },
  });

  let memberIds: [string, string];
  if (invite?.acceptedBy) {
    memberIds = [invite.inviterId, invite.acceptedBy];
  } else {
    const sorted = [...members].sort(
      (a, b) => a.joinedAt.getTime() - b.joinedAt.getTime() || a.userId.localeCompare(b.userId),
    );
    memberIds = [sorted[0].userId, sorted[1].userId];
  }
  return { coupleId: membership.coupleId, memberIds };
});

/**
 * As duas pessoas do casal para as telas: o usuário logado primeiro, `splitOrder` pela ordem
 * convidou/aceitou. A foto do parceiro usa URL assinada com a sessão (`avatars_select_partner`).
 */
export async function getCouplePlanningPeople(
  userId: string,
): Promise<[CouplePlanningPerson, CouplePlanningPerson] | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;

  const [profiles, emails] = await Promise.all([
    prisma.profile.findMany({ where: { userId: { in: context.memberIds } } }),
    Promise.all(context.memberIds.map((id) => getAuthEmail(id))),
  ]);
  const needsAvatar = profiles.some((profile) => profile.avatarPath);
  const supabase = needsAvatar ? await createSupabaseServerClient() : null;

  const people = await Promise.all(
    context.memberIds.map(async (memberId, index): Promise<CouplePlanningPerson> => {
      const profile = profiles.find((row) => row.userId === memberId);
      const names = {
        firstName: profile?.firstName ?? null,
        lastName: profile?.lastName ?? null,
        email: emails[index],
      };
      const avatarUrl =
        profile?.avatarPath && supabase ? await getAvatarSignedUrl(supabase, profile.avatarPath) : null;
      return {
        userId: memberId,
        // Só o primeiro nome aparece nas telas; sem nome, o email (como no perfil)
        firstName: names.firstName?.trim() ? names.firstName.trim() : getDisplayName(names),
        initials: getInitials(names),
        avatarUrl,
        isMe: memberId === userId,
        splitOrder: (index + 1) as 1 | 2,
      };
    }),
  );

  const [first, second] = people;
  return first.isMe ? [first, second] : [second, first];
}

/** Carimbos do planejamento do casal no mês; tudo falso sem linha; null sem casal. */
export async function getCouplePlanningState(
  userId: string,
  month: string,
): Promise<CouplePlanningState | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;
  const planning = await prisma.couplePlanning.findUnique({
    where: { coupleId_month: { coupleId: context.coupleId, month: toDbDate(month) } },
    select: { incomeSavedAt: true, expensesSavedAt: true, confirmedAt: true },
  });
  return {
    month,
    previousMonth: getPreviousPlanningMonth(month),
    incomeSaved: planning?.incomeSavedAt != null,
    expensesSaved: planning?.expensesSavedAt != null,
    confirmed: planning?.confirmedAt != null,
  };
}

/** Para a aba Casal da Home: o mês e se o planejamento já foi confirmado; null sem casal. */
export async function getCouplePlanningStatus(
  userId: string,
  month: string,
): Promise<CouplePlanningStatus | null> {
  const state = await getCouplePlanningState(userId, month);
  return state ? { month, confirmed: state.confirmed } : null;
}

export type CoupleIncomeItem = { name: string; amountCents: number };

/** Renda de uma pessoa no mês planejado e no mês anterior (para "Copiar dados anteriores"). */
export type CouplePersonIncome = {
  userId: string;
  incomes: CoupleIncomeItem[];
  previousIncomes: CoupleIncomeItem[];
};

/**
 * Receita das duas pessoas, as mesmas `incomes` do Planejamento individual (FR-016a), em centavos,
 * na ordem de criação. O usuário logado vem primeiro, como em `getCouplePlanningPeople`.
 */
export async function getCoupleIncomeStep(
  userId: string,
  month: string,
): Promise<CouplePersonIncome[] | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;
  const previousMonth = getPreviousPlanningMonth(month);

  const rows = await prisma.income.findMany({
    where: {
      userId: { in: context.memberIds },
      month: { in: [toDbDate(month), toDbDate(previousMonth)] },
    },
    orderBy: { createdAt: "asc" },
    select: { userId: true, month: true, name: true, amount: true },
  });

  const currentTime = toDbDate(month).getTime();
  const ordered = [userId, ...context.memberIds.filter((id) => id !== userId)];
  return ordered.map((memberId) => {
    const own = rows.filter((row) => row.userId === memberId);
    const toItem = (row: (typeof own)[number]): CoupleIncomeItem => ({
      name: row.name,
      amountCents: decimalToCents(row.amount),
    });
    return {
      userId: memberId,
      incomes: own.filter((row) => row.month.getTime() === currentTime).map(toItem),
      previousIncomes: own.filter((row) => row.month.getTime() !== currentTime).map(toItem),
    };
  });
}

export type CoupleExpenseItem = {
  name: string;
  amountCents: number;
  categoryId: string;
  categoryName: string;
};
export type CoupleGoalItem = {
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
};

/** Gastos e metas de um planejamento do casal, em centavos, na ordem da tela. */
export type CoupleExpensesLists = {
  essentials: CoupleExpenseItem[];
  free: CoupleExpenseItem[];
  goals: CoupleGoalItem[];
};

export type CoupleExpensesStepData = {
  current: CoupleExpensesLists;
  /** Mês anterior, para "Copiar dados anteriores" (R8) */
  previous: CoupleExpensesLists;
  categories: CategoryOption[];
};

async function readExpensesLists(coupleId: string, month: string): Promise<CoupleExpensesLists> {
  const planning = await prisma.couplePlanning.findUnique({
    where: { coupleId_month: { coupleId, month: toDbDate(month) } },
    select: {
      expenses: {
        orderBy: [{ group: "asc" }, { position: "asc" }],
        select: {
          group: true,
          name: true,
          amount: true,
          categoryId: true,
          category: { select: { name: true } },
        },
      },
      goals: {
        orderBy: { position: "asc" },
        select: {
          name: true,
          amount: true,
          categoryId: true,
          category: { select: { name: true } },
        },
      },
    },
  });
  const expenses = (planning?.expenses ?? []).map((row) => ({
    group: row.group,
    item: {
      name: row.name,
      amountCents: decimalToCents(row.amount),
      categoryId: row.categoryId,
      categoryName: row.category.name,
    },
  }));
  return {
    essentials: expenses.filter((row) => row.group === "essentials").map((row) => row.item),
    free: expenses.filter((row) => row.group === "free").map((row) => row.item),
    goals: (planning?.goals ?? []).map((row) => ({
      name: row.name,
      amountCents: decimalToCents(row.amount),
      categoryId: row.categoryId,
      categoryName: row.category?.name ?? null,
    })),
  };
}

/** Gastos e metas do casal no mês e no mês anterior, mais as opções de categoria. */
export async function getCoupleExpensesStep(
  userId: string,
  month: string,
): Promise<CoupleExpensesStepData | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;
  const [current, previous, categories] = await Promise.all([
    readExpensesLists(context.coupleId, month),
    readExpensesLists(context.coupleId, getPreviousPlanningMonth(month)),
    getCategoryOptions(),
  ]);
  return { current, previous, categories };
}
