"use client";
// Client Component: guarda a aba selecionada, troca com as setas do teclado (padrão de abas) e
// reflete a aba no endereço sem recarregar a página.

import { cn } from "cn";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useI18n } from "@/i18n/i18n-provider";

const VIEWS = ["couple", "individual"] as const;
export type HomeViewOption = (typeof VIEWS)[number];

/** Parâmetro do endereço que abre a Home na aba Casal (feature 011). */
export const VIEW_PARAM = "view";

/** Aba inicial a partir de `?view=` (só `couple` muda o padrão). */
export function parseHomeView(value: unknown): HomeViewOption {
  return value === "couple" ? "couple" : "individual";
}

type HomeViewTabsProps = {
  initialView?: HomeViewOption;
  individual: ReactNode;
  couple: ReactNode;
};

/** Atualiza `?view=` mantendo o caminho localizado e os demais parâmetros. */
function syncAddress(view: HomeViewOption) {
  const url = new URL(window.location.href);
  if (view === "couple") url.searchParams.set(VIEW_PARAM, "couple");
  else url.searchParams.delete(VIEW_PARAM);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Abas Casal e Individual da Home (features 009 e 011): cada aba controla um painel; só o painel ativo
 * é renderizado. Individual é a aba padrão.
 */
export function HomeViewTabs({ initialView = "individual", individual, couple }: HomeViewTabsProps) {
  const { t } = useI18n();
  const baseId = useId();
  const [view, setView] = useState<HomeViewOption>(initialView);
  const refs = useRef<Record<HomeViewOption, HTMLButtonElement | null>>({
    couple: null,
    individual: null,
  });

  function select(next: HomeViewOption) {
    setView(next);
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
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <div
          role="tablist"
          aria-label={t("home.tabsLabel")}
          className="inline-flex gap-1 rounded-lg bg-muted p-1"
        >
          {VIEWS.map((option) => {
            const selected = option === view;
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
                  "min-h-11 min-w-28 rounded-md px-4 text-sm transition-colors",
                  selected
                    ? "bg-card font-semibold text-foreground shadow-sm"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`home.tabs.${option}`)}
              </button>
            );
          })}
        </div>
      </div>
      <div role="tabpanel" id={panelId(view)} aria-labelledby={tabId(view)} className="flex flex-col gap-10">
        {view === "couple" ? couple : individual}
      </div>
    </div>
  );
}
