import { ArrowRight, ChartLine, PieChart } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";
import { CONTROL_PATH, PLANNING_PATH } from "@/lib/app-routes";

type HomeShortcutsProps = {
  /** Destino de "Ver controle completo": o individual por padrão; `null` esconde o atalho */
  controlHref?: string | null;
  /** Destino de "Acessar planejamento": o individual por padrão, ou a página livre do casal */
  planningHref?: string;
};

/** Atalhos para Planejamento e Controle no fim da Home (feature 009, FR-004). */
export async function HomeShortcuts({
  controlHref = CONTROL_PATH,
  planningHref = PLANNING_PATH,
}: HomeShortcutsProps = {}) {
  const { t, localizePath } = await getI18n();
  const links = [
    { href: planningHref, label: t("home.shortcuts.planning"), Icon: PieChart },
    ...(controlHref !== null
      ? [{ href: controlHref, label: t("home.shortcuts.control"), Icon: ChartLine }]
      : []),
  ];
  return (
    <nav aria-label={t("home.shortcutsLabel")} className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
      {links.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={localizePath(href)}
          className="flex min-h-18 items-center gap-3.5 rounded-xl border bg-card px-5 py-4 font-semibold transition-colors hover:bg-muted"
        >
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"
          >
            <Icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">{label}</span>
          <ArrowRight aria-hidden="true" className="size-4.5 shrink-0" />
        </Link>
      ))}
    </nav>
  );
}
