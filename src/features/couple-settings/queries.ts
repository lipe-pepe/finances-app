import "server-only";
import { getCouple, type CouplePerson } from "@/features/couple/queries";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { toDbDate } from "@/lib/calendar";
import { getCoupleSplitRule } from "@/features/couple-settings/split-rule";
import type { CoupleSplitRule } from "@/lib/couple-split-rule";
import { splitCouplePlanning } from "@/lib/couple-split";
import { decimalToCents } from "@/lib/money";
import { getCurrentPlanningMonth } from "@/lib/planning-month";
import { sumCents } from "@/lib/planning";
import { prisma } from "@/lib/prisma";
import type { UserColor } from "@/lib/user-color";

// Consultas da seção Casal das Configurações (feature 020). Todas partem do casal do usuário
// autenticado (Princípio V). A regra da divisão de um mês fica em `split-rule.ts`.

/** Pessoa no slider da divisão: a da esquerda é quem convidou. */
export type CoupleSplitPerson = { userId: string; firstName: string; color: UserColor; isMe: boolean };

export type CoupleSettingsView = {
  partner: CouplePerson;
  /** [esquerda = quem convidou, direita = quem aceitou] */
  people: [CoupleSplitPerson, CoupleSplitPerson];
  /** Divisão valendo no mês atual */
  rule: CoupleSplitRule;
  /** Valor inicial do slider: a porcentagem da pessoa da esquerda */
  initialLeftPercent: number;
};

/**
 * Dados da seção Casal, ou null sem casal (FR-008). O slider começa na porcentagem personalizada
 * lembrada (FR-023) ou, sem ela, na divisão efetiva do mês atual: 50 no meio a meio, a proporcional
 * arredondada (50 com renda zero) no proporcional.
 */
export async function getCoupleSettings(userId: string): Promise<CoupleSettingsView | null> {
  const [context, couple] = await Promise.all([getCoupleContext(userId), getCouple(userId)]);
  if (!context || !couple) return null;

  const month = getCurrentPlanningMonth(new Date());
  const [firstId, secondId] = context.memberIds;
  const [rule, incomeRows] = await Promise.all([
    getCoupleSplitRule(context.coupleId, month),
    prisma.income.findMany({
      where: { userId: { in: context.memberIds }, month: toDbDate(month) },
      select: { userId: true, amount: true },
    }),
  ]);

  const toPerson = (id: string): CoupleSplitPerson => {
    const person = id === userId ? couple.me : couple.partner;
    return { userId: id, firstName: person.firstName, color: person.color, isMe: id === userId };
  };

  return {
    partner: couple.partner,
    people: [toPerson(firstId), toPerson(secondId)],
    rule,
    initialLeftPercent: initialLeftPercent(rule, firstId, secondId, (id) =>
      sumCents(incomeRows.filter((row) => row.userId === id).map((row) => decimalToCents(row.amount))),
    ),
  };
}

function initialLeftPercent(
  rule: CoupleSplitRule,
  firstId: string,
  secondId: string,
  incomeOf: (id: string) => number,
): number {
  if (rule.customPercent !== null) {
    if (rule.customUserId === firstId) return rule.customPercent;
    if (rule.customUserId === secondId) return 100 - rule.customPercent;
  }
  if (rule.mode === "equal") return 50;
  const split = splitCouplePlanning({
    first: { incomeCents: incomeOf(firstId) },
    second: { incomeCents: incomeOf(secondId) },
    plannedCents: 0,
  });
  return split.incomeTotalCents === 0 ? 50 : split.first.percent;
}
