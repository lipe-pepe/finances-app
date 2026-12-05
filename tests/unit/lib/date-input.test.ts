import { describe, expect, it } from "vitest";
import { dateInputPattern, formatDateInput, maskDateInput, parseDateInput } from "@/lib/date-input";

// Data no formato do idioma do app (feature 022, US5, FR-008 e FR-009)

describe("dateInputPattern", () => {
  it("português com o dia primeiro, inglês com o mês primeiro", () => {
    expect(dateInputPattern("pt-BR")).toBe("DD/MM/AAAA");
    expect(dateInputPattern("en-US")).toBe("MM/DD/YYYY");
  });
});

describe("formatDateInput", () => {
  it("formata a data ISO no padrão do idioma", () => {
    expect(formatDateInput("2026-12-05", "pt-BR")).toBe("05/12/2026");
    expect(formatDateInput("2026-12-05", "en-US")).toBe("12/05/2026");
  });

  it("data inválida vira texto vazio", () => {
    expect(formatDateInput("", "pt-BR")).toBe("");
    expect(formatDateInput("2026-02-31", "pt-BR")).toBe("");
  });
});

describe("parseDateInput", () => {
  it("lê o texto na ordem do idioma", () => {
    expect(parseDateInput("03/04/2026", "pt-BR")).toBe("2026-04-03");
    expect(parseDateInput("04/03/2026", "en-US")).toBe("2026-04-03");
  });

  it("aceita espaços nas pontas", () => {
    expect(parseDateInput(" 05/12/2026 ", "pt-BR")).toBe("2026-12-05");
  });

  it.each(["31/02/2026", "3/4/26", "", "aa/bb/cccc", "05/13/2026", "00/12/2026"])(
    "recusa %j em pt-BR",
    (text) => {
      expect(parseDateInput(text, "pt-BR")).toBeNull();
    },
  );

  it("no inglês, 13 como mês é inválido", () => {
    expect(parseDateInput("13/05/2026", "en-US")).toBeNull();
  });
});

describe("maskDateInput", () => {
  it("insere as barras durante a digitação", () => {
    expect(maskDateInput("03122026")).toBe("03/12/2026");
    expect(maskDateInput("0312")).toBe("03/12");
    expect(maskDateInput("03/1")).toBe("03/1");
    expect(maskDateInput("03")).toBe("03");
  });

  it("ignora letras e corta em 8 dígitos", () => {
    expect(maskDateInput("0a3b12202699")).toBe("03/12/2026");
  });
});
