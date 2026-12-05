import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Cursor de mão em tudo que é clicável (feature 008, FR-025). O Tailwind 4 deixou os botões com
// cursor padrão, então a regra fica no CSS base; os componentes não podem forçar cursor-default.

const ROOT = resolve(__dirname, "../../..");
const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const baseLayer = css.slice(css.indexOf("@layer base {"));

function ruleFor(cursor: string): string {
  const match = new RegExp(`([^{}]+)\\{\\s*cursor:\\s*${cursor};\\s*\\}`).exec(baseLayer);
  if (!match) throw new Error(`Regra cursor: ${cursor} ausente no @layer base`);
  return match[1];
}

describe("cursor dos elementos clicáveis", () => {
  it("usa a mão em botões, links, itens de menu, abas, opções, sliders e afins", () => {
    const selectors = ruleFor("pointer");
    for (const selector of [
      "button:not(:disabled)",
      '[role="button"]:not([aria-disabled="true"])',
      '[role="menuitem"]',
      '[role="menuitemradio"]',
      '[role="option"]',
      '[role="tab"]',
      '[role="slider"]',
      '[role="combobox"]',
      "a[href]",
      "summary",
      "label[for]",
      "select:not(:disabled)",
    ]) {
      expect(selectors).toContain(selector);
    }
  });

  it("não sugere clique em elementos desabilitados", () => {
    const selectors = ruleFor("not-allowed");
    for (const selector of [":disabled", '[aria-disabled="true"]', "[data-disabled]"]) {
      expect(selectors).toContain(selector);
    }
  });

  // Exceção da feature 022 (FR-028): o ícone de categoria é um botão só para o tooltip, não clicável
  const CURSOR_DEFAULT_ALLOWED = ["src/components/category-icon-tooltip.tsx"];

  it("nenhum componente força cursor-default, fora as exceções registradas", () => {
    const dirs = ["src/components", "src/features", "src/i18n"];
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (
          path.endsWith(".tsx") &&
          !CURSOR_DEFAULT_ALLOWED.includes(path) &&
          readFileSync(join(ROOT, path), "utf8").includes("cursor-default")
        ) {
          offenders.push(path);
        }
      }
    };
    dirs.forEach(walk);
    expect(offenders).toEqual([]);
  });
});
