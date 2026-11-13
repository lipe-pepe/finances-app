import { Wallet } from "lucide-react";
import Link from "next/link";
import { AccountMenu } from "@/features/profile/components/account-menu";
import { getProfile } from "@/features/profile/queries";
import { APP_NAME } from "@/lib/app-name";
import { requireUserId } from "@/lib/auth";
import { HOME_PATH } from "@/lib/app-routes";
import { LanguageSwitcher } from "@/i18n/components/language-switcher";
import { getI18n } from "@/i18n/dictionaries";

/**
 * Cabeçalho da área logada: o nome da plataforma, que leva à Home (feature 009, FR-003), e, no
 * canto direito, o seletor de idioma (feature 008) e o avatar com "Perfil" e "Sair" (feature 005).
 * Planejamento e Controle são acessados pelos atalhos da Home (FR-002).
 */
export async function AppHeader() {
  const userId = await requireUserId();
  const [profile, { localizePath }] = await Promise.all([getProfile(userId), getI18n()]);

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 tablet:px-6">
        <Link
          href={localizePath(HOME_PATH)}
          className="flex min-h-11 items-center gap-2.5 font-bold tracking-tight text-foreground"
        >
          <span
            aria-hidden="true"
            className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <Wallet className="size-4" strokeWidth={2.2} />
          </span>
          <h1 className="text-base">{APP_NAME}</h1>
        </Link>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <AccountMenu profile={profile} />
        </div>
      </div>
    </header>
  );
}
