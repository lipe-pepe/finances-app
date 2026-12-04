"use server";

import { revalidatePath } from "next/cache";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { coupleSplitSchema } from "@/features/couple-settings/schemas";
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
