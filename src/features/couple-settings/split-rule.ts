import "server-only";
import { toDbDate } from "@/lib/calendar";
import { DEFAULT_SPLIT_RULE, type CoupleSplitRule } from "@/lib/couple-split-rule";
import { prisma } from "@/lib/prisma";

// Leitura da divisão do casal (feature 020), num módulo próprio porque as consultas do casal
// (planejamento, Home, Controle) e as das Configurações a usam, sem dependência circular.

/**
 * Divisão do casal valendo no mês (research R5): a linha com o maior `month <= M`. Sem linha (casal
 * que nunca escolheu, ou meses anteriores à primeira escolha), a divisão é a proporcional.
 */
export async function getCoupleSplitRule(coupleId: string, month: string): Promise<CoupleSplitRule> {
  const row = await prisma.coupleSplitSetting.findFirst({
    where: { coupleId, month: { lte: toDbDate(month) } },
    orderBy: { month: "desc" },
    select: { mode: true, customUserId: true, customPercent: true },
  });
  return row ?? DEFAULT_SPLIT_RULE;
}
