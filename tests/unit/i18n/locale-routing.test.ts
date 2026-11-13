import { describe, expect, it } from "vitest";
import {
  localizePath,
  parseAcceptLanguage,
  resolvePreferredLocale,
  splitLocale,
  switchLocalePath,
} from "@/i18n/locale-routing";

describe("splitLocale", () => {
  it("separa o idioma suportado do restante do caminho", () => {
    expect(splitLocale("/en-US/planning")).toEqual({ locale: "en-US", rest: "/planning" });
    expect(splitLocale("/pt-BR/control/x")).toEqual({ locale: "pt-BR", rest: "/control/x" });
    expect(splitLocale("/pt-BR")).toEqual({ locale: "pt-BR", rest: "/" });
    expect(splitLocale("/en-US/")).toEqual({ locale: "en-US", rest: "/" });
  });

  it("caminho sem idioma fica inteiro", () => {
    expect(splitLocale("/planning")).toEqual({ locale: null, rest: "/planning" });
    expect(splitLocale("/")).toEqual({ locale: null, rest: "/" });
  });

  it("remove um idioma não suportado do caminho", () => {
    expect(splitLocale("/fr-FR/control")).toEqual({ locale: null, rest: "/control" });
    expect(splitLocale("/en-us/control")).toEqual({ locale: null, rest: "/control" });
    expect(splitLocale("/es")).toEqual({ locale: null, rest: "/" });
  });
});

describe("parseAcceptLanguage", () => {
  it("ordena os idiomas por q", () => {
    expect(parseAcceptLanguage("pt;q=0.8,en-GB,en;q=0.9")).toEqual(["en-GB", "en", "pt"]);
  });

  it("ignora entradas vazias, q=0 e cabeçalho ausente", () => {
    expect(parseAcceptLanguage("fr, ,en;q=0")).toEqual(["fr"]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });
});

describe("resolvePreferredLocale", () => {
  it("usa o cookie válido antes do navegador", () => {
    expect(resolvePreferredLocale("en-US", "pt-BR")).toBe("en-US");
  });

  it("usa o primeiro idioma suportado do navegador", () => {
    expect(resolvePreferredLocale(undefined, "en-GB,en;q=0.9")).toBe("en-US");
    expect(resolvePreferredLocale("xx", "fr-FR,pt-PT;q=0.8,en;q=0.5")).toBe("pt-BR");
  });

  it("cai em pt-BR sem nenhuma indicação suportada", () => {
    expect(resolvePreferredLocale(undefined, "fr-FR")).toBe("pt-BR");
    expect(resolvePreferredLocale(undefined, null)).toBe("pt-BR");
  });
});

describe("localizePath / switchLocalePath", () => {
  it("prefixa o caminho com o idioma", () => {
    expect(localizePath("en-US", "/planning")).toBe("/en-US/planning");
    expect(localizePath("pt-BR", "/")).toBe("/pt-BR");
    expect(localizePath("pt-BR", "/planning?tab=present")).toBe("/pt-BR/planning?tab=present");
  });

  it("troca o idioma mantendo caminho e query", () => {
    expect(
      switchLocalePath("/pt-BR/planning", "tab=present&part=education", "en-US"),
    ).toBe("/en-US/planning?tab=present&part=education");
    expect(switchLocalePath("/en-US/profile", "", "pt-BR")).toBe("/pt-BR/profile");
    expect(switchLocalePath("/en-US", "?x=1", "pt-BR")).toBe("/pt-BR?x=1");
  });
});
