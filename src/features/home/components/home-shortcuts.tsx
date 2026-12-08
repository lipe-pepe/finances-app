import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";
import { CONTROL_PATH, PLANNING_PATH, withView } from "@/lib/app-routes";
import type { HomeViewOption } from "@/lib/home-view";

/**
 * Atalhos para Planejamento e Controle no fim da Home (feature 009, FR-004), em texto com uma seta
 * antes, alinhados à esquerda e abrindo na mesma aba (feature 024).
 */
export async function HomeShortcuts({ view }: { view: HomeViewOption }) {
  const { t, localizePath } = await getI18n();
  const links = [
    { path: PLANNING_PATH, label: t("home.shortcuts.planning") },
    { path: CONTROL_PATH, label: t("home.shortcuts.control") },
  ];
  return (
    <nav aria-label={t("home.shortcutsLabel")} className="flex flex-wrap gap-x-8 gap-y-2">
      {links.map(({ path, label }) => (
        <Link
          key={path}
          href={localizePath(withView(path, view))}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
