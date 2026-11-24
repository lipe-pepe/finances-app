import "server-only";
import { cache } from "react";
import { getAuthEmail } from "@/features/couple/auth-email";
import { getAvatarSignedUrl } from "@/features/profile/avatar-storage";
import { getProfile } from "@/features/profile/queries";
import { getDisplayName, getFirstNameOrEmail, getInitials } from "@/lib/initials";
import { DEFAULT_USER_COLOR, type UserColor } from "@/lib/user-color";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Pessoa do casal como aparece na aba Casal (mesmas regras do perfil, feature 005). */
export type CouplePerson = {
  displayName: string;
  /** Só o primeiro nome, ou o email sem nome (feature 013, FR-012) */
  firstName: string;
  initials: string;
  avatarUrl: string | null;
  /** Cor da pessoa (feature 013) */
  color: UserColor;
};

/** Casal do usuário logado: ele mesmo e o parceiro (feature 011, research R6). */
export type CoupleView = { me: CouplePerson; partner: CouplePerson };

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
    getAuthEmail(partnerId),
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
    me: {
      displayName: me.displayName,
      firstName: getFirstNameOrEmail(me),
      initials: me.initials,
      avatarUrl: me.avatarUrl,
      color: me.color,
    },
    partner: {
      displayName: getDisplayName(names),
      firstName: getFirstNameOrEmail(names),
      initials: getInitials(names),
      avatarUrl: partnerAvatarUrl,
      color: partnerProfile?.color ?? DEFAULT_USER_COLOR,
    },
  };
});
