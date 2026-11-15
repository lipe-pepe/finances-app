import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PERSON_TONE_BG_CLASSES } from "@/features/couple-planning/person-tone";
import { contrastRatio } from "@/lib/contrast";

// Os dois cinzas das pessoas do casal (feature 012, FR-028, research R11): contraste ≥ 3:1 entre si
// e com o fundo e o card, nos dois temas. Lê os tokens direto de src/app/globals.css.

const css = readFileSync(resolve(__dirname, "../../../src/app/globals.css"), "utf8");

function readTokens(block: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const match of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{3,6})\s*;/gi)) {
    tokens[match[1]] = match[2];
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
const dark = { ...light, ...readTokens(blockAt(css, css.indexOf("\n@media (prefers-color-scheme: dark) {"))) };

/** Token do tema por trás da classe `bg-<token>` de cada pessoa. */
const TONE_TOKENS = {
  1: PERSON_TONE_BG_CLASSES[1].replace("bg-", ""),
  2: PERSON_TONE_BG_CLASSES[2].replace("bg-", ""),
};

describe.each([
  ["claro", light],
  ["escuro", dark],
])("tons das pessoas do casal no tema %s", (_theme, tokens) => {
  it("os dois tons contrastam ≥ 3:1 entre si", () => {
    expect(contrastRatio(tokens[TONE_TOKENS[1]], tokens[TONE_TOKENS[2]])).toBeGreaterThanOrEqual(3);
  });

  it.each(["background", "card"])("cada tom contrasta ≥ 3:1 com %s", (surface) => {
    for (const tone of [1, 2] as const) {
      expect(contrastRatio(tokens[TONE_TOKENS[tone]], tokens[surface]), `tom ${tone}`).toBeGreaterThanOrEqual(3);
    }
  });
});
