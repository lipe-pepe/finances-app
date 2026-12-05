"use client";
// Client Component: lê e grava a escolha no localStorage e altera o atributo data-theme do <html>,
// APIs que só existem no navegador.

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import {
  THEME_STORAGE_KEY,
  THEME_TRANSITION_CLASS,
  THEME_TRANSITION_MS,
  parseTheme,
  type Theme,
} from "@/lib/theme";

/** Avisa quando o data-theme do <html> muda (pelo botão, pelo script do <head> ou pelo sistema). */
function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function getSnapshot(): Theme {
  return parseTheme(document.documentElement.getAttribute("data-theme")) ?? "light";
}

// No servidor o tema ainda não é conhecido; o script do <head> o aplica antes da pintura
function getServerSnapshot(): Theme {
  return "light";
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Troca o tema com uma transição suave de cores, ou direto com "reduzir movimento" (FR-004). */
function applyTheme(next: Theme): void {
  const root = document.documentElement;
  const apply = () => root.setAttribute("data-theme", next);
  if (prefersReducedMotion()) {
    apply();
    return;
  }
  if (typeof document.startViewTransition === "function") {
    document.startViewTransition(apply);
    return;
  }
  root.classList.add(THEME_TRANSITION_CLASS);
  apply();
  window.setTimeout(() => root.classList.remove(THEME_TRANSITION_CLASS), THEME_TRANSITION_MS);
}

/**
 * Botão de tema claro/escuro do cabeçalho (feature 022, US3, FR-003 a FR-005). O nome acessível diz
 * a ação; o ícone mostra o tema para o qual vai trocar. A escolha fica salva neste navegador.
 */
export function ThemeToggle() {
  const { t } = useI18n();
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function handleClick() {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Sem localStorage, a troca vale só nesta visita
    }
    applyTheme(next);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={t(next === "dark" ? "theme.toggleToDark" : "theme.toggleToLight")}
      onClick={handleClick}
      className="size-11"
    >
      {next === "dark" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
    </Button>
  );
}
