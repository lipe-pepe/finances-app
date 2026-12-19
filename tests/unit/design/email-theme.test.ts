import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { emailTheme } from "@/features/closing-emails/email-theme";
import { contrastRatio } from "@/lib/contrast";

// Feature 026 (Princípio VI): os valores do email são os do tema claro e passam no contraste AA.

const css = readFileSync(resolve(__dirname, "../../../src/app/globals.css"), "utf8");

function readTokens(block: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const match of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{3,6})\s*;/gi)) {
    tokens[match[1]] = match[2].toLowerCase();
  }
  return tokens;
}

function blockAt(source: string, start: number): string {
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, index);
    }
  }
  throw new Error("Bloco CSS sem fechamento");
}

const light = readTokens(blockAt(css, css.indexOf("\n:root {")));
const { color } = emailTheme;

// Cada cor do email e o token do tema claro que ela copia
const MAPPING: [keyof typeof color, string][] = [
  ["background", "background"],
  ["surface", "card"],
  ["text", "foreground"],
  ["textMuted", "muted-foreground"],
  ["border", "border"],
  ["brand", "brand"],
  ["brandText", "primary-foreground"],
  ["brandSoft", "brand-soft"],
  ["positive", "income-ink"],
  ["positiveSoft", "income-soft"],
  ["alert", "destructive"],
  ["alertSoft", "danger-soft"],
];

describe("email-theme", () => {
  it.each(MAPPING)("%s é igual ao token --%s do tema claro", (key, token) => {
    expect(light[token]).toBeDefined();
    expect(color[key].toLowerCase()).toBe(light[token]);
  });

  it("todas as cores do email têm um token correspondente", () => {
    expect(MAPPING.map(([key]) => key).sort()).toEqual(Object.keys(color).sort());
  });

  const PAIRS: [string, string, string][] = [
    ["text", color.text, color.background],
    ["text sobre superfície", color.text, color.surface],
    ["textMuted sobre fundo", color.textMuted, color.background],
    ["textMuted sobre superfície", color.textMuted, color.surface],
    ["texto do botão sobre a marca", color.brandText, color.brand],
    ["positivo sobre superfície", color.positive, color.surface],
    ["positivo sobre o suave", color.positive, color.positiveSoft],
    ["alerta sobre superfície", color.alert, color.surface],
    ["alerta sobre o suave", color.alert, color.alertSoft],
  ];

  it.each(PAIRS)("contraste AA (4,5:1): %s", (_name, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
