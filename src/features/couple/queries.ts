import "server-only";
import { cache } from "react";
import { getAvatarSignedUrl } from "@/features/profile/avatar-storage";
import { getProfile } from "@/features/profile/queries";
import { getDisplayName, getInitials } from "@/lib/initials";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Pessoa do casal como aparece na aba Casal (mesmas regras do perfil, feature 005). */
export type CouplePerson = {
  displayName: string;
  initials: string;
  avatarUrl: string | null;
};

/** Casal do usuário logado: ele mesmo e o parceiro (feature 011, research R6). */
export type CoupleView = { me: CouplePerson; partner: CouplePerson };

/** Email do parceiro, lido de `auth.users` (só leitura do schema auth; nunca é alterado). */
async function getPartnerEmail(partnerId: string): Promise<string> {
  const rows = await prisma.$queryRaw<{ email: string | null }[]>`
    SELECT email FROM auth.users WHERE id = ${partnerId}::uuid
  `;
  return rows[0]?.email ?? "";
}

/**
 * Casal do usuário, ou null sem casal. Só lê o casal do próprio usuário; a foto do parceiro usa URL
 * assinada com a sessão dele (política `avatars_select_partner`).
 */
export const getCouple = cache(async (userId: string): Promise<CoupleView | null> => {
  const membership = await prisma.coupleMember.findUnique({
    where: { userId },
    select: { couple: { select: { members: { select: { userId: true } } } } },
  });
  const partnerId = membership?.couple.members.find((member) => member.userId !== userId)?.userId;
  if (!partnerId) return null;

  const [me, partnerProfile, partnerEmail, supabase] = await Promise.all([
    getProfile(userId),
    prisma.profile.findUnique({ where: { userId: partnerId } }),
    getPartnerEmail(partnerId),
    createSupabaseServerClient(),
  ]);

  const names = {
    firstName: partnerProfile?.firstName ?? null,
    lastName: partnerProfile?.lastName ?? null,
    email: partnerEmail,
  };
  const partnerAvatarUrl = partnerProfile?.avatarPath
    ? await getAvatarSignedUrl(supabase, partnerProfile.avatarPath)
    : null;

  return {
    me: { displayName: me.displayName, initials: me.initials, avatarUrl: me.avatarUrl },
    partner: {
      displayName: getDisplayName(names),
      initials: getInitials(names),
      avatarUrl: partnerAvatarUrl,
    },
  };
});
