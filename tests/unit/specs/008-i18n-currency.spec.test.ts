import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import {
  localizePath,
  resolvePreferredLocale,
  splitLocale,
  switchLocalePath,
} from "@/i18n/locale-routing";
import { DEFAULT_LOCALE, LOCALES, resolveLocale } from "@/i18n/locales";
import { APP_NAME } from "@/lib/app-name";
import { categoryDisplayName } from "@/lib/category-style";
import { CURRENCIES, DEFAULT_CURRENCY, currencySchema } from "@/lib/currency";
import { formatMoney, parseAmountToCents } from "@/lib/money";
import { createAmountSchema } from "@/lib/validation";
import { getTestTranslator } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/008-i18n-currency/spec.md (Princípio II).

function keysOf(node: unknown, prefix = ""): string[] {
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : keysOf(value, `${prefix}${key}.`),
  );
}

const SEED_CATEGORIES = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Educação",
  "Lazer",
  "Contas e Serviços",
  "Viagem",
  "Reserva de Emergência",
  "Investimentos",
  "Outros",
];

describe("Spec 008 — US1: trocar o idioma", () => {
  it("FR-001: dois idiomas, pt-BR como padrão", () => {
    expect(LOCALES).toEqual(["pt-BR", "en-US"]);
    expect(DEFAULT_LOCALE).toBe("pt-BR");
  });

  it("FR-003/FR-009: o endereço carrega o idioma e a troca mantém caminho e aba", () => {
    expect(localizePath("en-US", "/planning")).toBe("/en-US/planning");
    expect(switchLocalePath("/pt-BR/planning", "tab=future", "en-US")).toBe(
      "/en-US/planning?tab=future",
    );
    expect(splitLocale("/planning")).toEqual({ locale: null, rest: "/planning" });
  });

  it("FR-007/FR-008: cookie, depois navegador, depois pt-BR", () => {
    expect(resolvePreferredLocale("en-US", "pt-BR")).toBe("en-US");
    expect(resolvePreferredLocale(undefined, "en-GB")).toBe("en-US");
    expect(resolvePreferredLocale(undefined, "fr-FR")).toBe("pt-BR");
  });

  it("FR-004: todo texto existe nos dois idiomas", () => {
    expect(keysOf(enUS).sort()).toEqual(keysOf(ptBR).sort());
  });

  it("FR-004: categorias do sistema são traduzidas; FR-006: dados do usuário não", () => {
    const en = getTestTranslator({ locale: "en-US" });
    for (const name of SEED_CATEGORIES) {
      expect(categoryDisplayName(en.t, name), name).not.toBe(name);
    }
    expect(categoryDisplayName(en.t, "Minha categoria")).toBe("Minha categoria");
  });

  it("FR-005/FR-023: o nome da plataforma não é traduzido (o valor vem da spec 019)", () => {
    // Igual nos dois idiomas: não está em nenhum dicionário
    expect(JSON.stringify(ptBR)).not.toContain(APP_NAME);
    expect(JSON.stringify(enUS)).not.toContain(APP_NAME);
    expect(JSON.stringify(ptBR)).not.toContain("Finanças Pessoais");
  });

  it("R6: valores digitados seguem o formato do idioma", () => {
    expect(parseAmountToCents("1,234.56", "en-US")).toBe(123456);
    expect(parseAmountToCents("1.234,56", "pt-BR")).toBe(123456);
    expect(createAmountSchema(resolveLocale("xx")).safeParse("1,234.56").success).toBe(false);
  });
});

describe("Spec 008 — US2/US3: moeda", () => {
  it("FR-013/FR-014: cinco moedas, Real brasileiro por padrão", () => {
    expect(CURRENCIES).toEqual(["BRL", "USD", "CAD", "GBP", "EUR"]);
    expect(DEFAULT_CURRENCY).toBe("BRL");
  });

  it("FR-020/FR-021: separadores pelo idioma, símbolo pela moeda", () => {
    expect(formatMoney(150000, "en-US", "BRL")).toBe("R$1,500.00");
    expect(formatMoney(150000, "en-US", "EUR")).toBe("€1,500.00");
    expect(formatMoney(150000, "pt-BR", "USD")).toBe("US$ 1.500,00");
    expect(formatMoney(150000, "pt-BR", "GBP")).toBe("£ 1.500,00");
    expect(formatMoney(100, "en-US", "USD")).not.toBe(formatMoney(100, "en-US", "CAD"));
  });

  it("FR-022: moeda fora das opções é rejeitada", () => {
    expect(currencySchema.safeParse("JPY").success).toBe(false);
  });

  it("FR-016: o aviso deixa claro que nada é convertido", () => {
    expect(ptBR.profile.currency.confirmDescription).toContain("não serão convertidos");
    expect(enUS.profile.currency.confirmDescription).toContain("will not be converted");
  });
});

describe("Spec 008 — US4: identidade e cursor", () => {
  it("FR-025: cursor de mão nos clicáveis e não-mão nos desabilitados", () => {
    const css = readFileSync(resolve(__dirname, "../../../src/app/globals.css"), "utf8");
    expect(css).toMatch(/button:not\(:disabled\)[\s\S]*?\{\s*cursor: pointer;/);
    expect(css).toMatch(/:disabled,[\s\S]*?\{\s*cursor: not-allowed;/);
  });
});
