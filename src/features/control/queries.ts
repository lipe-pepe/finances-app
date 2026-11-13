import "server-only";
import { getMonthLimits, type CategoryOption } from "@/features/planning/queries";
import { fromDbDate, getMonthRange, toDbDate } from "@/lib/calendar";
import { decimalToCents } from "@/lib/money";
import { toPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import type { PartCents, PartPercentages, PresentPart } from "@/lib/present-parts";

// Dados da página Controle já convertidos para tipos serializáveis (centavos em number e datas
// "YYYY-MM-DD"), prontos para Server e Client Components.

export type ActualExpenseItem = {
  id: string;
  name: string;
  amountCents: number;
  categoryId: string;
  categoryName: string;
  /** Dia do gasto, "YYYY-MM-DD" */
  spentOn: string;
  /** Parte do Momento Presente (feature 006) */
  part: PresentPart;
};

export type ControlData = {
  /** Dia de hoje no fuso da aplicação */
  today: string;
  categories: CategoryOption[];
  /** Gastos realizados do mês de `today`, mais recentes primeiro (FR-016, FR-021) */
  actualExpenses: ActualExpenseItem[];
  /** Porcentagem da Receita destinada ao Momento Presente */
  presentPercentage: number;
  /** Porcentagens das partes (somam presentPercentage) */
  partPercentages: PartPercentages;
  /** Limite de todo o Momento Presente: Receita × Momento Presente (feature 006, FR-029) */
  presentLimitCents: number;
  /** Limite de cada parte: Receita × porcentagem da parte (feature 006, FR-018) */
  partLimitCents: PartCents;
};

/**
 * Gastos realizados de um usuário num mês ("YYYY-MM-01"), mais recentes primeiro. Usado pelo
 * Controle e pela Home (feature 009).
 */
export async function getActualExpensesOfMonth(
  userId: string,
  month: string,
): Promise<ActualExpenseItem[]> {
  const { first, last } = getMonthRange(month);
  const rows = await prisma.actualExpense.findMany({
    where: { userId, spentOn: { gte: toDbDate(first), lte: toDbDate(last) } },
    include: { category: true },
    orderBy: [{ spentOn: "desc" }, { createdAt: "desc" }],
  });
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    amountCents: decimalToCents(row.amount),
    categoryId: row.categoryId,
    categoryName: row.category.name,
    spentOn: fromDbDate(row.spentOn),
    part: row.part,
  }));
}

/** Lê os dados do Controle de um usuário para o mês de `today`. Toda consulta filtra por userId. */
export async function getControlData(userId: string, today: string): Promise<ControlData> {
  const month = toPlanningMonth(today);
  const [actualExpenses, limits, categoryRows] = await Promise.all([
    getActualExpensesOfMonth(userId, month),
    // Limites do planejamento do mês de `today` (feature 010)
    getMonthLimits(userId, month),
    prisma.category.findMany(),
  ]);

  return {
    today,
    // Ordenação em pt-BR para não depender da collation do banco
    categories: categoryRows
      .map((row) => ({ id: row.id, name: row.name }))
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")),
    actualExpenses,
    presentPercentage: limits.presentPercentage,
    partPercentages: limits.partPercentages,
    presentLimitCents: limits.presentLimitCents,
    partLimitCents: limits.partLimitCents,
  };
}
