import { describe, expect, it } from "vitest";
import {
  MAX_AMOUNT_CENTS,
  centsToDecimalString,
  centsToInputString,
  decimalToCents,
  currencySymbol,
  formatMoney,
  parseAmountToCents,
} from "@/lib/money";

describe("parseAmountToCents em pt-BR", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,56", 123456],
    ["1234.56", 123456],
    ["1234", 123400],
    ["1.250,5", 125050],
    ["0,10", 10],
    ["R$ 1.500,00", 150000],
    [" 450,75 ", 45075],
    ["999.999.999,99", 99_999_999_999],
    ["1.234", 123400],
  ])("converte %s em %i centavos", (input, expected) => {
    expect(parseAmountToCents(input, "pt-BR")).toBe(expected);
  });

  it.each(["", "abc", "-1", "-10,00", "1,234", "1.234.56", "12,3a", "1,", ",50", "1..000"])(
    "rejeita %j",
    (input) => {
      expect(parseAmountToCents(input, "pt-BR")).toBeNull();
    },
  );

  it("aceita zero sintaticamente (a regra de > 0 fica no schema)", () => {
    expect(parseAmountToCents("0", "pt-BR")).toBe(0);
  });
});

describe("conversões", () => {
  it("centsToDecimalString gera o formato aceito pelo banco", () => {
    expect(centsToDecimalString(123456)).toBe("1234.56");
    expect(centsToDecimalString(5)).toBe("0.05");
    expect(centsToDecimalString(MAX_AMOUNT_CENTS)).toBe("999999999.99");
  });

  it("decimalToCents converte valores do banco sem erro de ponto flutuante", () => {
    expect(decimalToCents("1250.5")).toBe(125050);
    expect(decimalToCents("0.1")).toBe(10);
    expect(decimalToCents("999999999.99")).toBe(MAX_AMOUNT_CENTS);
    expect(decimalToCents({ toString: () => "12.34" })).toBe(1234);
  });

  it("centsToInputString gera o valor para edição em formulário", () => {
    expect(centsToInputString(125050)).toBe("1250,50");
  });
});

describe("formatMoney em pt-BR com BRL", () => {
  it("formata no padrão monetário brasileiro", () => {
    expect(formatMoney(123456, "pt-BR", "BRL")).toBe("R$ 1.234,56");
    expect(formatMoney(0, "pt-BR", "BRL")).toBe("R$ 0,00");
  });

  it("soma centavos exatamente (R$ 0,10 + R$ 0,20 = R$ 0,30)", () => {
    expect(formatMoney(10 + 20, "pt-BR", "BRL")).toBe("R$ 0,30");
  });
});

describe("formatMoney (feature 008, research R5)", () => {
  it.each([
    ["pt-BR", "BRL", "R$ 1.500,00"],
    ["pt-BR", "USD", "US$ 1.500,00"],
    ["pt-BR", "CAD", "CA$ 1.500,00"],
    ["pt-BR", "GBP", "£ 1.500,00"],
    ["pt-BR", "EUR", "€ 1.500,00"],
    ["en-US", "BRL", "R$1,500.00"],
    ["en-US", "USD", "$1,500.00"],
    ["en-US", "CAD", "CA$1,500.00"],
    ["en-US", "GBP", "£1,500.00"],
    ["en-US", "EUR", "€1,500.00"],
  ] as const)("%s + %s → %s", (locale, currency, expected) => {
    expect(formatMoney(150000, locale, currency)).toBe(expected);
  });

  it("formata valores negativos e zero", () => {
    expect(formatMoney(0, "en-US", "USD")).toBe("$0.00");
    expect(formatMoney(-1050, "pt-BR", "BRL")).toBe("-R$ 10,50");
  });
});

describe("currencySymbol", () => {
  it("devolve o símbolo da moeda no idioma", () => {
    expect(currencySymbol("pt-BR", "USD")).toBe("US$");
    expect(currencySymbol("en-US", "USD")).toBe("$");
    expect(currencySymbol("en-US", "CAD")).toBe("CA$");
    expect(currencySymbol("pt-BR", "BRL")).toBe("R$");
    expect(currencySymbol("en-US", "EUR")).toBe("€");
  });
});

describe("parseAmountToCents (research R6)", () => {
  it.each([
    ["1.234,56", 123456],
    ["1234,56", 123456],
    ["1234.56", 123456],
    ["1.234", 123400],
    ["R$ 10", 1000],
    ["US$ 1.500,00", 150000],
  ])("pt-BR: %s → %i", (input, expected) => {
    expect(parseAmountToCents(input, "pt-BR")).toBe(expected);
  });

  it.each(["1,234", "1,234.56", "abc"])("pt-BR rejeita %j", (input) => {
    expect(parseAmountToCents(input, "pt-BR")).toBeNull();
  });

  it.each([
    ["1,234.56", 123456],
    ["1234.56", 123456],
    ["1,234", 123400],
    ["1234", 123400],
    ["$10", 1000],
    ["US$ 10", 1000],
    ["CA$ 2.5", 250],
    ["€10", 1000],
    ["£ 0.10", 10],
    ["999,999,999.99", 99_999_999_999],
  ])("en-US: %s → %i", (input, expected) => {
    expect(parseAmountToCents(input, "en-US")).toBe(expected);
  });

  it.each(["1.234", "1234,56", "1,23", "-1", "1,2345", "1.2.3", ""])("en-US rejeita %j", (input) => {
    expect(parseAmountToCents(input, "en-US")).toBeNull();
  });
});

describe("centsToInputString por idioma", () => {
  it("usa o separador decimal do idioma", () => {
    expect(centsToInputString(125050, "pt-BR")).toBe("1250,50");
    expect(centsToInputString(125050, "en-US")).toBe("1250.50");
  });
});
