"use client";
// Client Component: reaplica o tema com useLayoutEffect (API do navegador) e troca o tipo do
// <script> entre servidor e cliente, como no guia "Preventing Flash" do Next.

import { useLayoutEffect } from "react";
import { THEME_INIT_SCRIPT, applyStoredTheme } from "@/lib/theme";

/**
 * Script do tema no <head> (feature 022, FR-005). No carregamento da página, o script roda antes da
 * primeira pintura. No cliente, ele vira `text/plain` (o React não avisa nem o executa de novo) e o
 * useLayoutEffect reaplica o tema caso o React tenha limpado o atributo do <html> (remount do
 * Strict Mode em desenvolvimento); em produção, não muda nada.
 */
export function ThemeScript() {
  useLayoutEffect(() => {
    applyStoredTheme();
  }, []);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
    />
  );
}
