"use server";

import { fieldError, ok, type ActionResult } from "@/lib/action-result";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import {
  generateInviteToken,
  hashInviteToken,
  inviteExpiresAt,
} from "@/features/couple/invites";

/**
 * Gera o convite de parceiro do usuário logado (feature 011, contracts/server-actions.md). O
 * convite pendente anterior é substituído (FR-006). O token só é devolvido aqui, uma vez.
 */
export async function createPartnerInvite(): Promise<
  ActionResult<{ token: string; expiresAt: string }>
> {
  return authenticatedAction(async (userId) => {
    const paired = await prisma.coupleMember.findUnique({ where: { userId }, select: { userId: true } });
    if (paired) {
      return fieldError("invite", "couple.errors.alreadyPaired");
    }

    const token = generateInviteToken();
    const expiresAt = inviteExpiresAt();
    await prisma.$transaction([
      prisma.partnerInvite.updateMany({
        where: { inviterId: userId, status: "pending" },
        data: { status: "replaced" },
      }),
      prisma.partnerInvite.create({
        data: { inviterId: userId, tokenHash: hashInviteToken(token), expiresAt },
      }),
    ]);
    return ok({ token, expiresAt: expiresAt.toISOString() });
  });
}
