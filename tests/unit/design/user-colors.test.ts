import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { USER_COLORS } from "@/lib/user-color";

// Tokens --user-* (feature 013, FR-011, SC-004): valor nos dois temas e contraste ≥ 3:1 contra
// fundo e card. Lê os tokens direto de src/app/globals.css.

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
const darkOverrides = readTokens(blockAt(css, css.indexOf('\n:root[data-theme="dark"] {')));
const dark = { ...light, ...darkOverrides };

describe.each([
  ["claro", light, light],
  ["escuro", dark, darkOverrides],
])("cores de pessoa no tema %s", (_theme, tokens, own) => {
  it.each(USER_COLORS)("%s tem valor próprio no tema", (color) => {
    expect(own[`user-${color.replace("_", "-")}`]).toBeTruthy();
  });

  // Feature 024: amarelo e rosa no tema claro ficam abaixo de 3:1, sem contorno, por decisão do
  // usuário (constituição 1.6.0)
  it.each(["background", "card"])("as demais cores contrastam ≥ 3:1 com %s", (surface) => {
    for (const color of USER_COLORS) {
      if (tokens === light && (color === "yellow" || color === "pink")) continue;
      const token = `user-${color.replace("_", "-")}`;
      expect(contrastRatio(tokens[token], tokens[surface]), color).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("amarelo e rosa de usuário (feature 024)", () => {
  it("têm os tons novos", () => {
    expect(light["user-yellow"]).toBe("#eab308");
    expect(light["user-pink"]).toBe("#f472b6");
    expect(dark["user-pink"]).toBe("#fbcfe8");
  });

  it.each([
    ["claro", light],
    ["escuro", dark],
  ])("nenhuma cor é igual à da marca no tema %s", (_theme, tokens) => {
    expect(tokens.brand).toBeTruthy();
    for (const color of USER_COLORS) {
      expect(tokens[`user-${color.replace("_", "-")}`], color).not.toBe(tokens.brand);
    }
  });
});

// Juntos, na Home do casal (feature 014, research R6): token neutro com contraste ≥ 3:1
describe.each([
  ["claro", light],
  ["escuro", dark],
])("cor de Juntos no tema %s", (_theme, tokens) => {
  it.each(["background", "card"])("--couple-together contrasta ≥ 3:1 com %s", (surface) => {
    expect(tokens["couple-together"]).toBeTruthy();
    expect(contrastRatio(tokens["couple-together"], tokens[surface])).toBeGreaterThanOrEqual(3);
  });
});
