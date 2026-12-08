import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";
import { CONTROL_PATH, PLANNING_PATH, withView } from "@/lib/app-routes";
import type { HomeViewOption } from "@/lib/home-view";

/**
 * Atalhos para Planejamento e Controle no fim da Home (feature 009, FR-004), em texto simples e
 * abrindo na mesma aba (feature 024).
 */
export async function HomeShortcuts({ view }: { view: HomeViewOption }) {
  const { t, localizePath } = await getI18n();
  const links = [
    { path: PLANNING_PATH, label: t("home.shortcuts.planning") },
    { path: CONTROL_PATH, label: t("home.shortcuts.control") },
  ];
  return (
    <nav aria-label={t("home.shortcutsLabel")} className="flex flex-wrap justify-center gap-x-8 gap-y-2">
      {links.map(({ path, label }) => (
        <Link
          key={path}
          href={localizePath(withView(path, view))}
          className="inline-flex min-h-11 items-center rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
