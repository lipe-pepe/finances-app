import "server-only";
import { toDbDate } from "@/lib/calendar";
import { prisma } from "@/lib/prisma";

// Consultas do Fechamento do mês (feature 025). Toda consulta é filtrada pelo casal ou pelo usuário
// autenticado (Princípio V).

/** O acerto do casal no mês está marcado como acertado? (existe linha em couple_settlements) */
export async function isMonthSettled(coupleId: string, month: string): Promise<boolean> {
  const row = await prisma.coupleSettlement.findUnique({
    where: { coupleId_month: { coupleId, month: toDbDate(month) } },
    select: { coupleId: true },
  });
  return row !== null;
}

/** Abas em que o usuário dispensou a faixa do começo do mês, para o mês fechado `month`. */
export async function getClosingDismissals(
  userId: string,
  month: string,
): Promise<{ individual: boolean; couple: boolean }> {
  const rows = await prisma.closingDismissal.findMany({
    where: { userId, month: toDbDate(month) },
    select: { view: true },
  });
  return {
    individual: rows.some((row) => row.view === "individual"),
    couple: rows.some((row) => row.view === "couple"),
  };
}
