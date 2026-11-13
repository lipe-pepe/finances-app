"use client";
// Client Component: guarda a aba selecionada e troca com as setas do teclado (padrão de abas).

import { cn } from "cn";
import { useRef, useState, type KeyboardEvent } from "react";
import { useI18n } from "@/i18n/i18n-provider";

const VIEWS = ["couple", "individual"] as const;
type HomeViewOption = (typeof VIEWS)[number];

/**
 * Abas Casal e Individual (feature 009, FR-005). Só visuais nesta feature: trocar de aba não muda
 * nenhum dado; Individual vem selecionada.
 */
export function HomeViewTabs() {
  const { t } = useI18n();
  const [view, setView] = useState<HomeViewOption>("individual");
  const refs = useRef<Record<HomeViewOption, HTMLButtonElement | null>>({
    couple: null,
    individual: null,
  });

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = VIEWS.indexOf(view);
    const next = VIEWS[(index + (event.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length];
    setView(next);
    refs.current[next]?.focus();
  }

  return (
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
            ref={(element) => {
              refs.current[option] = element;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => setView(option)}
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
  );
}
