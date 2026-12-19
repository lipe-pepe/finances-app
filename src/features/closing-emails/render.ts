import "server-only";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Monta o HTML e o texto puro de um email de fechamento (feature 026, research R6, FR-016).

export type RenderedEmail = { html: string; text: string };

/**
 * HTML do email (com `<!doctype html>`) a partir do elemento raiz, que é um `<html>`, e texto puro
 * com as linhas dadas. As linhas vêm das mesmas strings do dicionário, com as URLs por extenso.
 */
export function renderClosingEmail(element: ReactElement, textLines: string[]): RenderedEmail {
  return {
    html: `<!doctype html>${renderToStaticMarkup(element)}`,
    text: `${textLines.join("\n")}\n`,
  };
}
