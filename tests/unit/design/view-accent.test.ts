import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, parseHex } from "@/lib/contrast";
import { USER_COLORS } from "@/lib/user-color";

// Cor do contexto (feature 024, FR-015): contraste das 11 cores como cor de ação, nos dois temas.

const css = readFileSync(resolve(__dirname, "../../../src/app/globals.css"), "utf8");

function block(selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`Bloco ausente: ${selector}`);
  return css.slice(start, css.indexOf("\n}", start));
}

function declarations(source: string): Record<string, string> {
  return Object.fromEntries(
    [...source.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
  );
}

const light = declarations(block(":root"));
const dark = { ...light, ...declarations(block(':root[data-theme="dark"]')) };

/** Mistura em sRGB, como `color-mix(in srgb, a (1 - peso), b peso)`. */
function mix(a: string, b: string, weight: number): string {
  const [x, y] = [parseHex(a), parseHex(b)];
  return `#${x
    .map((channel, index) => Math.round(channel * (1 - weight) + y[index] * weight))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Resolve hex, `var()` e o `color-mix` usado no hover. */
function value(tokens: Record<string, string>, name: string): string {
  const raw = tokens[name];
  if (!raw) throw new Error(`Token ausente: ${name}`);
  const reference = /^var\(--([a-z0-9-]+)\)$/.exec(raw);
  if (reference) return value(tokens, reference[1]);
  const hover = /^color-mix\(in srgb, var\(--([a-z0-9-]+)\), (black|white) 12%\)$/.exec(raw);
  if (hover) return mix(value(tokens, hover[1]), hover[2] === "black" ? "#000000" : "#ffffff", 0.12);
  return raw;
}

type Pairs = { color: string; foreground: string; hover: string; ink: string; soft: string; ring: string };

function check(tokens: Record<string, string>, pairs: Pairs) {
  const ratio = (a: string, b: string) => contrastRatio(a, b);
  expect(ratio(pairs.foreground, pairs.color)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(pairs.foreground, pairs.hover)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(pairs.ink, pairs.soft)).toBeGreaterThanOrEqual(4.5);
  expect(ratio(pairs.ink, value(tokens, "card"))).toBeGreaterThanOrEqual(4.5);
  expect(ratio(pairs.ring, value(tokens, "background"))).toBeGreaterThanOrEqual(3);
  expect(ratio(pairs.ring, value(tokens, "card"))).toBeGreaterThanOrEqual(3);
}

describe.each([
  ["claro", light],
  ["escuro", dark],
])("cor do contexto no tema %s", (_theme, tokens) => {
  it("a marca passa em todos os pares", () => {
    check(tokens, {
      color: value(tokens, "brand"),
      foreground: value(tokens, "primary-foreground"),
      hover: value(tokens, "primary-hover"),
      ink: value(tokens, "brand-ink"),
      soft: value(tokens, "brand-soft"),
      ring: value(tokens, "brand"),
    });
  });

  it.each(USER_COLORS.map((color) => color.replace("_", "-")))("%s passa em todos os pares", (color) => {
    const weight = parseInt(value(tokens, "primary-soft-mix"), 10) / 100;
    check(tokens, {
      color: value(tokens, `user-${color}`),
      foreground: value(tokens, `user-${color}-foreground`),
      hover: value(tokens, `user-${color}-hover`),
      ink: value(tokens, `user-${color}-ink`),
      soft: mix(value(tokens, "card"), value(tokens, `user-${color}`), weight),
      // O foco usa o -ink, que é escuro também no amarelo e no rosa
      ring: value(tokens, `user-${color}-ink`),
    });
  });
});

describe("regras data-accent", () => {
  it.each(USER_COLORS.map((color) => color.replace("_", "-")))("%s vem depois do tema escuro", (color) => {
    const rule = css.indexOf(`:root:has([data-accent="${color}"])`);
    expect(rule).toBeGreaterThan(css.indexOf('\n:root[data-theme="dark"] {'));
    expect(css.slice(rule, css.indexOf("\n}", rule))).toContain(`--primary: var(--user-${color});`);
    expect(css.slice(rule, css.indexOf("\n}", rule))).toContain(`--ring: var(--user-${color}-ink);`);
  });
});
