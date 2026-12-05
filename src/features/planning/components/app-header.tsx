import { cn } from "cn";
import { CalendarRange, Gift, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { AppLogo } from "@/components/app-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AccountMenu } from "@/features/profile/components/account-menu";
import { getProfile } from "@/features/profile/queries";
import { requireUserId } from "@/lib/auth";
import { HOME_PATH, WISHLIST_PATH } from "@/lib/app-routes";
import { LanguageSwitcher } from "@/i18n/components/language-switcher";
import { getI18n } from "@/i18n/dictionaries";

/** Link do cabeçalho marcado como atual; `null` quando a página não é de nenhum (Configurações). */
export type AppHeaderSection = "planning" | "wishlist";

type AppHeaderProps = {
  /** Padrão "planning": as páginas da área de planejamento não precisam passar a prop */
  current?: AppHeaderSection | null;
};

const NAV_LINKS: { section: AppHeaderSection; path: string; labelKey: string; Icon: LucideIcon }[] = [
  { section: "planning", path: HOME_PATH, labelKey: "nav.planning", Icon: CalendarRange },
  { section: "wishlist", path: WISHLIST_PATH, labelKey: "nav.wishlist", Icon: Gift },
];

/**
 * Cabeçalho da área logada: a logo da plataforma, que leva à Home (feature 009, FR-003), os links
 * "Planejamento" e "Lista de Desejos" (feature 021, FR-001) e, no canto direito, o botão de tema
 * (feature 022), o seletor de idioma (feature 008) e o avatar com "Configurações" e "Sair" (features 005 e 020).
 * O link atual vem por prop (Server Component, sem usePathname) e tem `aria-current`, peso e borda
 * inferior, nunca só a cor (FR-002). Abaixo de `tablet`, os links vão para uma segunda linha.
 */
export async function AppHeader({ current = "planning" }: AppHeaderProps) {
  const userId = await requireUserId();
  const [profile, { t, localizePath }] = await Promise.all([getProfile(userId), getI18n()]);

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 tablet:px-6">
        <Link href={localizePath(HOME_PATH)} className="flex min-h-11 items-center text-foreground">
          <h1>
            <AppLogo />
          </h1>
        </Link>
        <nav
          aria-label={t("nav.label")}
          className="order-last grid w-full grid-cols-2 tablet:order-none tablet:mr-auto tablet:flex tablet:w-auto tablet:gap-2"
        >
          {NAV_LINKS.map(({ section, path, labelKey, Icon }) => {
            const active = section === current;
            return (
              <Link
                key={section}
                href={localizePath(path)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-2 border-b-2 px-3 text-sm transition-colors",
                  active
                    ? "border-primary font-semibold text-foreground"
                    : "border-transparent font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {t(labelKey)}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1">
          {/* Tema claro/escuro ao lado do idioma (feature 022, FR-003) */}
          <ThemeToggle />
          <LanguageSwitcher />
          <AccountMenu profile={profile} />
        </div>
      </div>
    </header>
  );
}
