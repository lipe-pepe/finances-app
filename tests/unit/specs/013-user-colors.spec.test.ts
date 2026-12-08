import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { contrastRatio } from "@/lib/contrast";
import { getFirstNameOrEmail } from "@/lib/initials";
import { DEFAULT_USER_COLOR, USER_COLORS, userColorSchema } from "@/lib/user-color";

// Teste unitário rastreável à spec specs/013-user-colors/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");
const css = read("src/app/globals.css");
const schema = read("prisma/schema.prisma");
const migration = read("prisma/migrations/20261117000000_user_colors/migration.sql");

function block(source: string, start: number): string {
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}" && --depth === 0) return source.slice(open + 1, index);
  }
  throw new Error("Bloco CSS sem fechamento");
}
function tokens(source: string): Record<string, string> {
  return Object.fromEntries([...source.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{3,6})\s*;/gi)].map((m) => [m[1], m[2]]));
}
const light = tokens(block(css, css.indexOf("\n:root {")));
const dark = { ...light, ...tokens(block(css, css.indexOf('\n:root[data-theme="dark"] {'))) };

describe("Spec 013 — cores (FR-001, FR-002, FR-009)", () => {
  it("FR-001/FR-002: são 11 cores, na ordem do espectro, também no enum do banco", () => {
    expect(USER_COLORS).toHaveLength(11);
    const enumBody = schema.slice(schema.indexOf("enum UserColor {"));
    const values = enumBody.slice(enumBody.indexOf("{") + 1, enumBody.indexOf("@@map")).trim().split(/\s+/);
    expect(values).toEqual([...USER_COLORS]);
    expect(migration).toContain("CREATE TYPE \"user_color\"");
  });

  it("FR-009: o padrão é Azul, no schema e na migração, e valores fora da lista são recusados", () => {
    expect(DEFAULT_USER_COLOR).toBe("blue");
    expect(schema).toMatch(/color\s+UserColor\s+@default\(blue\)/);
    expect(migration).toMatch(/NOT NULL DEFAULT 'blue'/);
    expect(userColorSchema.safeParse("grey").success).toBe(false);
  });

  it("FR-010: a migração dá Amarelo a quem aceitou nos casais existentes", () => {
    expect(migration).toMatch(/'yellow'/);
    expect(migration).toMatch(/accepted_by/);
  });

  it("FR-002: todas as cores têm nome nos dois idiomas", () => {
    for (const dictionary of [ptBR, enUS]) {
      for (const color of USER_COLORS) {
        expect(dictionary.profile.color.names[color], color).toBeTruthy();
      }
    }
  });
});

describe("Spec 013 — contraste (FR-011, SC-004)", () => {
  it.each([["claro", light], ["escuro", dark]])("as 11 cores, ou o contorno (feature 024), têm ≥ 3:1 com fundo e card no tema %s", (_name, theme) => {
    for (const color of USER_COLORS) {
      const value = theme[`user-${color.replace("_", "-")}`];
      const edge = theme[`user-${color.replace("_", "-")}-edge`];
      for (const surface of [theme.background, theme.card]) {
        const best = Math.max(contrastRatio(value, surface), contrastRatio(edge, surface));
        expect(best, color).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe("Spec 013 — regra do casal (FR-005, FR-006, FR-009)", () => {
  it("as mensagens de cor do parceiro e do convite existem nos dois idiomas", () => {
    for (const dictionary of [ptBR, enUS]) {
      expect(dictionary.profile.color.takenByPartner).toBeTruthy();
      expect(dictionary.couple.confirm.chooseColor).toBeTruthy();
      expect(dictionary.couple.confirm.colorTaken).toBeTruthy();
      expect(dictionary.validation.colorInvalid).toBeTruthy();
    }
  });
});

describe("Spec 013 — primeiro nome (FR-012)", () => {
  it("usa só o primeiro nome, e o email sem nome", () => {
    expect(getFirstNameOrEmail({ firstName: "Michael", lastName: "Kyle", email: "m@x.com" })).toBe("Michael");
    expect(getFirstNameOrEmail({ firstName: null, lastName: null, email: "m@x.com" })).toBe("m@x.com");
  });
});
