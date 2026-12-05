"use client";
// Client Component: menu suspenso com estado aberto/fechado, foco e navegação por teclado (Radix).

import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/actions";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import type { ProfileView } from "@/features/profile/queries";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { SETTINGS_SECTION_PATHS } from "@/lib/app-routes";

type AccountMenuProps = {
  profile: Pick<ProfileView, "avatarUrl" | "initials" | "displayName" | "email" | "color">;
};

/** Avatar do cabeçalho que abre o menu "Configurações" / "Sair" (feature 005; feature 020, FR-001). */
export function AccountMenu({ profile }: AccountMenuProps) {
  const { t } = useI18n();
  const localizedPath = useLocalizedPath();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("profile.accountMenuLabel", { name: profile.displayName })}
        className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <UserAvatar
          avatarUrl={profile.avatarUrl}
          initials={profile.initials}
          alt={t("profile.avatarAlt", { name: profile.displayName })}
          size="sm"
          color={profile.color}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={16} className="w-64 max-w-xs">
        <DropdownMenuLabel className="flex min-w-0 flex-col gap-0.5 px-2 py-2">
          <span className="truncate font-semibold text-foreground">{profile.displayName}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{profile.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-11">
          <Link href={localizedPath(SETTINGS_SECTION_PATHS.profile)}>
            <Settings aria-hidden="true" />
            {t("settings.menuSettings")}
          </Link>
        </DropdownMenuItem>
        <form action={signOut}>
          <DropdownMenuItem asChild className="min-h-11 w-full">
            <button type="submit">
              <LogOut aria-hidden="true" />
              {t("profile.menuSignOut")}
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
