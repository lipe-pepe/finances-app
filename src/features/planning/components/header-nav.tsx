"use client";
// Client Component: os links levam a aba atual, que muda no navegador (feature 024).

import { cn } from "cn";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useView } from "@/features/view/components/view-provider";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { CONTROL_PATH, HOME_PATH, LISTS_PATH, PLANNING_PATH, withView } from "@/lib/app-routes";

/** Link do cabeçalho marcado como atual; `null` quando a página não é de nenhum. */
export type AppHeaderSection = "planning" | "control" | "lists";

// Links só com texto, sem ícone (feature 022, FR-001); a mesma lista vale para o menu do celular
const NAV_LINKS: { section: AppHeaderSection; path: string; labelKey: string }[] = [
  { section: "planning", path: PLANNING_PATH, labelKey: "nav.planning" },
  { section: "control", path: CONTROL_PATH, labelKey: "nav.control" },
  { section: "lists", path: LISTS_PATH, labelKey: "nav.lists" },
];

type HeaderLinksProps = {
  current: AppHeaderSection | null;
  className?: string;
  linkClassName?: string;
  /** O menu do celular fecha ao escolher um link */
  onNavigate?: () => void;
};

export function HeaderLinks({ current, className, linkClassName, onNavigate }: HeaderLinksProps) {
  const { t } = useI18n();
  const localizedPath = useLocalizedPath();
  const { view } = useView();
  return (
    <nav aria-label={t("nav.label")} className={className}>
      {NAV_LINKS.map(({ section, path, labelKey }) => {
        const active = section === current;
        return (
          <Link
            key={section}
            href={withView(localizedPath(path), view)}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "inline-flex min-h-11 items-center px-3 text-sm transition-colors",
              active
                ? "font-semibold text-foreground"
                : "font-normal text-muted-foreground hover:text-foreground",
              linkClassName,
            )}
          >
            {t(labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}

/** Links do cabeçalho em telas a partir de `tablet`. */
export function HeaderNav({ current }: { current: AppHeaderSection | null }) {
  return <HeaderLinks current={current} className="mr-auto hidden gap-2 tablet:flex" />;
}

/** Link da logo para a Home na aba atual. */
export function HeaderHomeLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const localizedPath = useLocalizedPath();
  const { view } = useView();
  return <Link {...props} href={withView(localizedPath(HOME_PATH), view)} />;
}
