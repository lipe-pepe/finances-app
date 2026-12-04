"use server";

import { revalidatePath } from "next/cache";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { coupleSplitSchema } from "@/features/couple-settings/schemas";
import { buildShareSnapshots } from "@/features/couple-settings/share-snapshots";
import { getCoupleSplitRule } from "@/features/couple-settings/split-rule";
import { fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { ROOT_LAYOUT_ROUTE } from "@/lib/app-routes";
import { currentPlanningMonthDate, getCurrentPlanningMonth } from "@/lib/planning-month";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";

/**
 * Salva a divisão do casal do usuário logado (feature 020, FR-017 a FR-023; contracts/server-actions.md).
 * Vale do mês atual em diante: grava (ou sobrescreve) a linha do mês atual, nunca a de meses
 * passados. No personalizado, a porcentagem da esquerda do slider é de quem convidou; nos outros
 * modos, a porcentagem lembrada da divisão vigente é copiada (FR-023).
 */
export async function saveCoupleSplit(input: unknown): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = coupleSplitSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    const context = await getCoupleContext(userId);
    if (!context) return fieldError("split", "couple.errors.notPaired");

    const now = new Date();
    const month = currentPlanningMonthDate(now);
    const remembered =
      parsed.data.mode === "custom"
        ? { customUserId: context.memberIds[0], customPercent: parsed.data.leftPercent }
        : await rememberedPercent(context.coupleId, getCurrentPlanningMonth(now));

    const data = { mode: parsed.data.mode, ...remembered, updatedBy: userId };
    await prisma.coupleSplitSetting.upsert({
      where: { coupleId_month: { coupleId: context.coupleId, month } },
      create: { coupleId: context.coupleId, month, ...data },
      update: data,
    });

    // A divisão muda os números da Home, dos planejamentos e do Controle (research R11)
    revalidatePath(ROOT_LAYOUT_ROUTE, "layout");
    return ok();
  });
}

/** Porcentagem personalizada da divisão vigente, mantida ao trocar para outro modo. */
async function rememberedPercent(coupleId: string, month: string) {
  const rule = await getCoupleSplitRule(coupleId, month);
  return { customUserId: rule.customUserId, customPercent: rule.customPercent };
}

/**
 * Desfaz a parceria do usuário logado, para as duas pessoas (feature 020, FR-013 a FR-016;
 * contracts/server-actions.md). Numa transação: congela a parte de cada um em "Gastos do Casal" nos
 * meses anteriores, marca o casal como desfeito e apaga os membros. Os dados do casal ficam
 * guardados; sem membros, o RLS e as consultas deixam de mostrá-los (research R3).
 */
export async function dissolveCouple(): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const context = await getCoupleContext(userId);
    if (!context) return fieldError("couple", "couple.errors.notPaired");

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      // Outra requisição pode ter desfeito o casal entre a leitura e a transação
      const members = await tx.coupleMember.deleteMany({ where: { coupleId: context.coupleId } });
      if (members.count === 0) return;
      const snapshots = await buildShareSnapshots(tx, context, currentPlanningMonthDate(now));
      if (snapshots.length > 0) {
        await tx.coupleShareSnapshot.createMany({ data: snapshots, skipDuplicates: true });
      }
      await tx.couple.update({ where: { id: context.coupleId }, data: { dissolvedAt: now } });
    });

    // O estado do casal muda em todas as telas (Home, planejamentos, Controle, Configurações)
    revalidatePath(ROOT_LAYOUT_ROUTE, "layout");
    return ok();
  });
}
