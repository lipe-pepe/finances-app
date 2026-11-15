"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { inputLocale, type WithLocale } from "@/i18n/locales";
import { localizePath } from "@/i18n/locale-routing";
import { fieldError, ok, type ActionResult } from "@/lib/action-result";
import { HOME_PATH, HOME_ROUTE } from "@/lib/app-routes";
import { VIEW_PARAM } from "@/lib/home-view";
import { inviteErrorMessageKey } from "@/lib/invite-path";
import { userColorSchema } from "@/lib/user-color";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import {
  acceptPartnerInvite,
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

/**
 * Aceita o convite pela tela de confirmação (feature 011, FR-008): é a única forma de formar um
 * casal, sempre por POST. Refaz todas as checagens (research R4); na recusa devolve a chave da
 * mensagem do motivo (e, para a cor, o erro vai no campo `color`, feature 013); no sucesso redireciona para a aba Casal da Home no idioma recebido.
 */
export async function acceptInvite(
  input: WithLocale<{ token: unknown; color?: unknown }>,
): Promise<ActionResult> {
  const result = await authenticatedAction(async (userId) => {
    if (typeof input?.token !== "string") {
      return fieldError("invite", inviteErrorMessageKey("invalid"));
    }
    // Cor opcional de quem aceita (feature 013): só obrigatória quando as cores são iguais
    const color = input.color === undefined ? undefined : userColorSchema.safeParse(input.color);
    if (color && !color.success) {
      return fieldError("color", "validation.colorInvalid");
    }
    const accepted = await acceptPartnerInvite(userId, input.token, color?.data);
    if (!accepted.ok) {
      return "colorTaken" in accepted
        ? fieldError("color", "couple.confirm.colorTaken")
        : fieldError("invite", inviteErrorMessageKey(accepted.error));
    }
    revalidatePath(HOME_ROUTE, "page");
    return ok();
  });
  if (!result.ok) return result;

  // Fora do authenticatedAction: o redirect do Next é lançado como erro e não pode virar UNKNOWN
  redirect(`${localizePath(inputLocale(input), HOME_PATH)}?${VIEW_PARAM}=couple`);
}
