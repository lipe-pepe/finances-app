import { AppLogo } from "@/components/app-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderMenu } from "@/features/planning/components/header-menu";
import {
  HeaderHomeLink,
  HeaderNav,
  type AppHeaderSection,
} from "@/features/planning/components/header-nav";
import { AccountMenu } from "@/features/profile/components/account-menu";
import { getProfile } from "@/features/profile/queries";
import { requireUserId } from "@/lib/auth";
import { LanguageSwitcher } from "@/i18n/components/language-switcher";

export type { AppHeaderSection };

type AppHeaderProps = {
  /** Link atual; `null` quando a página não é de nenhum (Home e Configurações) */
  current: AppHeaderSection | null;
};

/**
 * Cabeçalho da área logada: a logo, que leva à Home (feature 009, FR-003), os links Planejamento,
 * Controle e Listas, o botão de tema (feature 022), o seletor de idioma (feature 008) e o avatar
 * (features 005 e 020). Links e logo mantêm a aba Casal ou Individual (feature 024), por isso o
 * cabeçalho precisa estar dentro de um ViewScope. Abaixo de `tablet`, fica numa linha só: logo,
 * avatar e o menu lateral com links, idioma e tema.
 */
export async function AppHeader({ current }: AppHeaderProps) {
  const userId = await requireUserId();
  const profile = await getProfile(userId);

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-x-4 px-4 py-3 tablet:px-6">
        <HeaderHomeLink className="flex min-h-11 items-center text-foreground tablet:mr-0">
          <h1>
            <AppLogo />
          </h1>
        </HeaderHomeLink>
        <HeaderNav current={current} />
        <div className="flex items-center gap-1">
          {/* Tema claro/escuro ao lado do idioma (feature 022, FR-003) */}
          <div className="hidden items-center gap-1 tablet:flex">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
          <AccountMenu profile={profile} />
          <HeaderMenu current={current} />
        </div>
      </div>
    </header>
  );
}
