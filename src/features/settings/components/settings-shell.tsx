import { User, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "cn";
import { BackLink } from "@/components/back-link";
import { AppHeader } from "@/features/planning/components/app-header";
import { ViewScope } from "@/features/view/components/view-scope";
import { getI18n } from "@/i18n/dictionaries";
import { HOME_PATH, SETTINGS_SECTION_PATHS, withView, type SettingsSection } from "@/lib/app-routes";

type SettingsShellProps = {
  /** Seção aberta; destaca o item do menu lateral */
  active: SettingsSection;
  children: ReactNode;
};

const SECTIONS: { key: SettingsSection; icon: LucideIcon }[] = [
  { key: "profile", icon: User },
  { key: "couple", icon: Users },
];

/**
 * Moldura da página de Configurações (feature 020, FR-004 e FR-007): cabeçalho, voltar, título e o
 * menu lateral com Perfil e Casal. Cada seção é uma rota e a seção ativa chega por prop, então o
 * menu é renderizado no servidor. No celular, o menu vira uma linha acima do conteúdo.
 */
export async function SettingsShell({ active, children }: SettingsShellProps) {
  const { t, localizePath } = await getI18n();

  return (
    <ViewScope fixedView={active === "profile" ? "individual" : "couple"}>
      {/* As Configurações não são um link do cabeçalho: nenhum fica marcado (feature 021) */}
      <AppHeader current={null} />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
        <BackLink href={withView(localizePath(HOME_PATH), "individual")} />
        <h1 className="text-3xl font-bold tracking-tight">{t("settings.title")}</h1>
        <div className="flex flex-col gap-6 tablet:flex-row tablet:items-start tablet:gap-8">
          <nav aria-label={t("settings.navLabel")} className="tablet:w-52 tablet:shrink-0">
            <ul className="flex gap-1 border-b tablet:flex-col tablet:border-b-0">
              {SECTIONS.map(({ key, icon: Icon }) => {
                const isActive = key === active;
                return (
                  <li key={key} className="min-w-0 flex-1 tablet:flex-none">
                    <Link
                      href={localizePath(SETTINGS_SECTION_PATHS[key])}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        // Indicador embaixo no celular e à esquerda a partir do tablet, além do negrito
                        "-mb-px flex min-h-11 items-center justify-center gap-2 border-b-2 px-3 text-sm transition-colors tablet:mb-0 tablet:justify-start tablet:rounded-r-lg tablet:border-b-0 tablet:border-l-2",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        isActive
                          ? "border-primary-edge bg-muted font-semibold text-foreground"
                          : "border-transparent font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      {t(`settings.sections.${key}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
        </div>
      </main>
    </ViewScope>
  );
}
