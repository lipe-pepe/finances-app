import "server-only";
import { cache } from "react";
import { getAuthEmail } from "@/features/couple/auth-email";
import { getAvatarSignedUrl } from "@/features/profile/avatar-storage";
import { toDbDate } from "@/lib/calendar";
import { getCoupleLimits } from "@/lib/couple-limits";
import { getCoupleShare, type CoupleShareCents } from "@/lib/couple-share";
import { splitCouplePlanning } from "@/lib/couple-split";
import { toSplitPeople } from "@/lib/couple-split-rule";
import { getCoupleSplitRule } from "@/features/couple-settings/split-rule";
import { decimalToCents } from "@/lib/money";
import { sumCents } from "@/lib/planning";
import { getCategoryOptions, type CategoryOption } from "@/features/planning/categories";
import type { CouplePlanningStepState } from "@/lib/couple-planning-step";
import { DEFAULT_USER_COLOR, type UserColor } from "@/lib/user-color";
import { getFirstNameOrEmail, getInitials } from "@/lib/initials";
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
  /** Cor da pessoa (feature 013); azul sem linha em `profiles` */
  color: UserColor;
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
        firstName: getFirstNameOrEmail(names),
        initials: getInitials(names),
        avatarUrl,
        color: profile?.color ?? DEFAULT_USER_COLOR,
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
  /** Item de origem das listas (features 021 e 023); null sem origem */
  listItemId: string | null;
};
export type CoupleGoalItem = {
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
  /** Item da Lista de Metas de origem e o "Total" gravado (feature 023) */
  listItemId: string | null;
  listItemTotalCents: number | null;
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
          coupleListItemId: true,
        },
      },
      goals: {
        orderBy: { position: "asc" },
        select: {
          name: true,
          amount: true,
          categoryId: true,
          category: { select: { name: true } },
          coupleListItemId: true,
          listItemTotal: true,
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
      listItemId: row.coupleListItemId,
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
      listItemId: row.coupleListItemId,
      listItemTotalCents: row.listItemTotal ? decimalToCents(row.listItemTotal) : null,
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

export type CoupleReviewPerson = CouplePlanningPerson & {
  incomeCents: number;
  percent: number;
  shareCents: number;
  remainingCents: number;
};

export type CoupleReview = {
  month: string;
  previousMonth: string;
  /** Na ordem de exibição: o usuário logado primeiro */
  people: [CoupleReviewPerson, CoupleReviewPerson];
  incomeTotalCents: number;
  essentialsCents: number;
  freeCents: number;
  goalsCents: number;
  plannedCents: number;
  /** Quanto o planejado passa da renda do casal (0 quando cabe) */
  excessCents: number;
};

/**
 * Revisão: rendas, totais dos grupos e a divisão do casal no mês (feature 020; por padrão,
 * proporcional à renda), com `first` = quem convidou e `second` = quem aceitou, então os dois veem
 * os mesmos valores (`splitCouplePlanning`).
 */
export async function getCoupleReview(userId: string, month: string): Promise<CoupleReview | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;
  const [people, incomeRows, lists, rule] = await Promise.all([
    getCouplePlanningPeople(userId),
    prisma.income.findMany({
      where: { userId: { in: context.memberIds }, month: toDbDate(month) },
      select: { userId: true, amount: true },
    }),
    readExpensesLists(context.coupleId, month),
    getCoupleSplitRule(context.coupleId, month),
  ]);
  if (!people) return null;

  const incomeOf = (memberId: string) =>
    sumCents(incomeRows.filter((row) => row.userId === memberId).map((row) => decimalToCents(row.amount)));
  const essentialsCents = sumCents(lists.essentials.map((item) => item.amountCents));
  const freeCents = sumCents(lists.free.map((item) => item.amountCents));
  const goalsCents = sumCents(lists.goals.map((item) => item.amountCents));
  const plannedCents = essentialsCents + freeCents + goalsCents;

  const split = splitCouplePlanning({
    ...toSplitPeople(rule, context.memberIds, incomeOf),
    plannedCents,
  });
  const withSplit = (person: CouplePlanningPerson): CoupleReviewPerson => {
    const share = person.splitOrder === 1 ? split.first : split.second;
    return { ...person, incomeCents: incomeOf(person.userId), ...share };
  };

  return {
    month,
    previousMonth: getPreviousPlanningMonth(month),
    people: [withSplit(people[0]), withSplit(people[1])],
    incomeTotalCents: split.incomeTotalCents,
    essentialsCents,
    freeCents,
    goalsCents,
    plannedCents,
    excessCents: split.excessCents,
  };
}

export type CouplePlanPageItem = {
  id: string;
  name: string;
  amountCents: number;
  categoryId: string | null;
  categoryName: string | null;
  /** Só nas metas (feature 023) */
  listItemId?: string | null;
  listItemTotalCents?: number | null;
};

/** Parte de uma pessoa nos totais da página do casal (feature 017, FR-002 a FR-005). */
export type CouplePlanSplitPerson = {
  userId: string;
  /** Primeiro nome, ou o email quando o perfil não tem nome */
  firstName: string;
  /** Cor da pessoa; nunca aparece sem o nome */
  color: UserColor;
  isMe: boolean;
  /** Inteiro 0–100; as duas somam 100; renda zero → 50/50 */
  percent: number;
  /** Parte em gastos essenciais + livres */
  presentCents: number;
  /** Parte nas metas */
  futureCents: number;
};

/** Dados da aba Casal do Planejamento (feature 015): listas do mês com o `id` de cada item. */
export type CouplePlanPageData = {
  month: string;
  essentials: CouplePlanPageItem[];
  free: CouplePlanPageItem[];
  goals: CouplePlanPageItem[];
  /** Totais por grupo, em centavos */
  essentialsCents: number;
  freeCents: number;
  goalsCents: number;
  categories: CategoryOption[];
  /** Divisão dos totais entre as duas pessoas, usuário logado primeiro (feature 017) */
  split: { people: [CouplePlanSplitPerson, CouplePlanSplitPerson] };
};

/**
 * Gastos essenciais, livres e metas do casal no mês, com o `id` de cada item (para editar e
 * apagar), os totais por grupo e as categorias. Null sem casal ou sem planejamento no mês.
 */
export async function getCouplePlanPageData(
  userId: string,
  month: string,
): Promise<CouplePlanPageData | null> {
  const context = await getCoupleContext(userId);
  if (!context) return null;
  const [planning, categories, incomeRows, people, rule] = await Promise.all([
    prisma.couplePlanning.findUnique({
      where: { coupleId_month: { coupleId: context.coupleId, month: toDbDate(month) } },
      select: {
        expenses: {
          orderBy: [{ group: "asc" }, { position: "asc" }],
          select: {
            id: true,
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
            id: true,
            name: true,
            amount: true,
            categoryId: true,
            category: { select: { name: true } },
            coupleListItemId: true,
            listItemTotal: true,
          },
        },
      },
    }),
    getCategoryOptions(),
    prisma.income.findMany({
      where: { userId: { in: context.memberIds }, month: toDbDate(month) },
      select: { userId: true, amount: true },
    }),
    getCouplePlanningPeople(userId),
    getCoupleSplitRule(context.coupleId, month),
  ]);
  if (!planning || !people) return null;

  const expenses = planning.expenses.map((row) => ({
    group: row.group,
    item: {
      id: row.id,
      name: row.name,
      amountCents: decimalToCents(row.amount),
      categoryId: row.categoryId,
      categoryName: row.category.name,
    },
  }));
  const essentials = expenses.filter((row) => row.group === "essentials").map((row) => row.item);
  const free = expenses.filter((row) => row.group === "free").map((row) => row.item);
  const goals = planning.goals.map((row) => ({
    id: row.id,
    name: row.name,
    amountCents: decimalToCents(row.amount),
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    listItemId: row.coupleListItemId,
    listItemTotalCents: row.listItemTotal ? decimalToCents(row.listItemTotal) : null,
  }));
  const essentialsCents = sumCents(essentials.map((item) => item.amountCents));
  const freeCents = sumCents(free.map((item) => item.amountCents));
  const goalsCents = sumCents(goals.map((item) => item.amountCents));

  // Mesma conta do item "Gastos do Casal" do planejamento individual (spec 015, getCoupleShare),
  // com a divisão do casal no mês (feature 020)
  const incomeOf = (memberId: string) =>
    sumCents(incomeRows.filter((row) => row.userId === memberId).map((row) => decimalToCents(row.amount)));
  const { first, second } = toSplitPeople(rule, context.memberIds, incomeOf);
  const limits = getCoupleLimits({ first, second, plannedCents: essentialsCents + freeCents + goalsCents });
  const share = getCoupleShare({ first, second, essentialsCents, freeCents, goalsCents });
  const toSplitPerson = (person: CouplePlanningPerson): CouplePlanSplitPerson => {
    const isFirst = person.splitOrder === 1;
    const personShare = isFirst ? share.first : share.second;
    return {
      userId: person.userId,
      firstName: person.firstName,
      color: person.color,
      isMe: person.isMe,
      percent: (isFirst ? limits.first : limits.second).percent,
      presentCents: personShare.essentialsCents + personShare.freeCents,
      futureCents: personShare.goalsCents,
    };
  };

  return {
    month,
    essentials,
    free,
    goals,
    essentialsCents,
    freeCents,
    goalsCents,
    categories,
    split: { people: [toSplitPerson(people[0]), toSplitPerson(people[1])] },
  };
}

/**
 * Parte do usuário logado nos gastos do casal do mês (feature 015, FR-018 a FR-021): cada balde
 * (gastos essenciais, livres e metas) dividido pela divisão do casal no mês (feature 020; por
 * padrão, pela renda dos dois), na ordem convidou/aceitou.
 * Feature 020: sem casal ativo com a etapa Gastos salva no mês, devolve a parte congelada quando a
 * parceria foi desfeita (só existe nos meses anteriores ao fim dela); senão, null.
 */
export async function getCoupleShareOfMonth(
  userId: string,
  month: string,
): Promise<CoupleShareCents | null> {
  const context = await getCoupleContext(userId);
  const monthDate = toDbDate(month);
  const planning = context
    ? await prisma.couplePlanning.findUnique({
        where: { coupleId_month: { coupleId: context.coupleId, month: monthDate } },
        select: { expensesSavedAt: true },
      })
    : null;
  // Sem casal ativo com a etapa Gastos salva no mês: a parte congelada ao desfazer, se houver (R6)
  if (!context || !planning?.expensesSavedAt) return getShareSnapshot(userId, monthDate);

  const [incomeRows, lists, rule] = await Promise.all([
    prisma.income.findMany({
      where: { userId: { in: context.memberIds }, month: monthDate },
      select: { userId: true, amount: true },
    }),
    readExpensesLists(context.coupleId, month),
    getCoupleSplitRule(context.coupleId, month),
  ]);
  const incomeOf = (memberId: string) =>
    sumCents(incomeRows.filter((row) => row.userId === memberId).map((row) => decimalToCents(row.amount)));
  const [firstId] = context.memberIds;
  const share = getCoupleShare({
    ...toSplitPeople(rule, context.memberIds, incomeOf),
    essentialsCents: sumCents(lists.essentials.map((item) => item.amountCents)),
    freeCents: sumCents(lists.free.map((item) => item.amountCents)),
    goalsCents: sumCents(lists.goals.map((item) => item.amountCents)),
  });
  return userId === firstId ? share.first : share.second;
}

/** Parte congelada do usuário nos gastos do casal no mês (feature 020, FR-015a), ou null. */
async function getShareSnapshot(userId: string, month: Date): Promise<CoupleShareCents | null> {
  const snapshot = await prisma.coupleShareSnapshot.findUnique({
    where: { userId_month: { userId, month } },
    select: { essentials: true, free: true, goals: true },
  });
  if (!snapshot) return null;
  return {
    essentialsCents: decimalToCents(snapshot.essentials),
    freeCents: decimalToCents(snapshot.free),
    goalsCents: decimalToCents(snapshot.goals),
  };
}
