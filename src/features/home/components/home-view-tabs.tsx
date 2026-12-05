"use client";
// Client Component: troca as abas com as setas do teclado (padrão de abas) e reflete a aba no
// endereço sem recarregar a página. O estado da aba fica no HomeShell (feature 014).

import { cn } from "cn";
import { Heart, User, type LucideIcon } from "lucide-react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useI18n } from "@/i18n/i18n-provider";
import { HOME_VIEWS as VIEWS, VIEW_PARAM, type HomeViewOption } from "@/lib/home-view";

/** Ícone de cada aba (feature 011, US4): só traço, sem fundo. */
const ICONS: Record<HomeViewOption, LucideIcon> = { couple: Heart, individual: User };

type HomeViewTabsProps = {
  view: HomeViewOption;
  onSelect: (view: HomeViewOption) => void;
  /** Controles do mês, à esquerda das abas na mesma linha (feature 014) */
  leading?: ReactNode;
  /** Rótulo da lista de abas; sem ele, o da Home (a Lista de Desejos usa o próprio, feature 021) */
  ariaLabel?: string;
  /** Conteúdo do painel da aba selecionada */
  children: ReactNode;
};

/** Atualiza `?view=` mantendo o caminho localizado e os demais parâmetros. */
function syncAddress(view: HomeViewOption) {
  const url = new URL(window.location.href);
  if (view === "couple") url.searchParams.set(VIEW_PARAM, "couple");
  else url.searchParams.delete(VIEW_PARAM);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Abas Casal e Individual da Home (features 009 e 011), com ícones de coração e pessoa: a lista de
 * abas fica na mesma linha dos controles do mês e o painel da aba selecionada logo abaixo.
 */
export function HomeViewTabs({ view, onSelect, leading, ariaLabel, children }: HomeViewTabsProps) {
  const { t } = useI18n();
  const baseId = useId();
  const refs = useRef<Record<HomeViewOption, HTMLButtonElement | null>>({
    couple: null,
    individual: null,
  });

  function select(next: HomeViewOption) {
    onSelect(next);
    syncAddress(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = VIEWS.indexOf(view);
    const next = VIEWS[(index + (event.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length];
    select(next);
    refs.current[next]?.focus();
  }

  const tabId = (option: HomeViewOption) => `${baseId}-tab-${option}`;
  const panelId = (option: HomeViewOption) => `${baseId}-panel-${option}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">{leading}</div>
        <div
          role="tablist"
          aria-label={ariaLabel ?? t("home.tabsLabel")}
          className="inline-flex gap-1 rounded-lg bg-muted p-1"
        >
          {VIEWS.map((option) => {
            const selected = option === view;
            const Icon = ICONS[option];
            return (
              <button
                key={option}
                id={tabId(option)}
                ref={(element) => {
                  refs.current[option] = element;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={selected ? panelId(option) : undefined}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(option)}
                onKeyDown={handleKeyDown}
                className={cn(
                  "inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-md px-4 text-sm transition-colors",
                  selected
                    ? "bg-card font-semibold text-foreground shadow-sm"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {t(`home.tabs.${option}`)}
              </button>
            );
          })}
        </div>
      </div>
      <div role="tabpanel" id={panelId(view)} aria-labelledby={tabId(view)} className="flex flex-col gap-10">
        {children}
      </div>
    </div>
  );
}
