import "server-only";
import type { ReactElement } from "react";
import { renderNode } from "@/features/closing-emails/render-markup";

// Monta o HTML e o texto puro de um email de fechamento (feature 026, research R6, FR-016). O HTML
// vem do renderizador próprio de render-markup.ts: o Next 16 não aceita `react-dom/server` aqui.

export type RenderedEmail = { html: string; text: string };

/**
 * HTML do email (com `<!doctype html>`) a partir do elemento raiz, que é um `<html>`, e texto puro
 * com as linhas dadas. As linhas vêm das mesmas strings do dicionário, com as URLs por extenso.
 */
export function renderClosingEmail(element: ReactElement, textLines: string[]): RenderedEmail {
  return {
    html: `<!doctype html>${renderNode(element)}`,
    text: `${textLines.join("\n")}\n`,
  };
}
