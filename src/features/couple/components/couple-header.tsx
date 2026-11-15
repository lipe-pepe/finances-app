"use client";
// Client Component: usa o UserAvatar (fallback de iniciais no navegador) e as traduções do contexto.

import type { CoupleView } from "@/features/couple/queries";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import { DEFAULT_USER_COLOR } from "@/lib/user-color";
import { useI18n } from "@/i18n/i18n-provider";

/** Topo da aba Casal (feature 011, US3): avatares sobrepostos e "Fulano e Ciclano". */
export function CoupleHeader({ couple }: { couple: CoupleView }) {
  const { t } = useI18n();
  const names = t("couple.names", { me: couple.me.displayName, partner: couple.partner.displayName });
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div role="img" aria-label={names} className="flex shrink-0 items-center">
        <UserAvatar avatarUrl={couple.me.avatarUrl} initials={couple.me.initials} alt="" size="md" color={DEFAULT_USER_COLOR} />
        <UserAvatar
          avatarUrl={couple.partner.avatarUrl}
          initials={couple.partner.initials}
          alt=""
          size="md"
          color={DEFAULT_USER_COLOR}
          className="-ml-3"
        />
      </div>
      <p className="min-w-0 truncate text-lg font-semibold">{names}</p>
    </div>
  );
}
