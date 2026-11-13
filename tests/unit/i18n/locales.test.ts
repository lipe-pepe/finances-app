import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, LOCALES, hasLocale, resolveLocale } from "@/i18n/locales";

describe("locales", () => {
  it("suporta exatamente pt-BR e en-US, com pt-BR como padrão", () => {
    expect(LOCALES).toEqual(["pt-BR", "en-US"]);
    expect(DEFAULT_LOCALE).toBe("pt-BR");
  });

  it("hasLocale aceita só os códigos exatos", () => {
    expect(hasLocale("pt-BR")).toBe(true);
    expect(hasLocale("en-US")).toBe(true);
    expect(hasLocale("en-us")).toBe(false);
    expect(hasLocale("fr-FR")).toBe(false);
    expect(hasLocale(undefined)).toBe(false);
  });

  it("resolveLocale cai no padrão para valores inválidos", () => {
    expect(resolveLocale("en-US")).toBe("en-US");
    expect(resolveLocale("xx")).toBe("pt-BR");
    expect(resolveLocale(null)).toBe("pt-BR");
    expect(resolveLocale(42)).toBe("pt-BR");
  });
});
