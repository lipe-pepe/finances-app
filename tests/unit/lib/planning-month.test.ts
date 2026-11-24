import { describe, expect, it } from "vitest";
import {
  formatPlanningMonth,
  getCurrentPlanningMonth,
  getPreviousPlanningMonth,
  isClosedMonth,
  listMonthsDescending,
  lowerFirstInSentence,
  monthInSentence,
  toPlanningMonth,
} from "@/lib/planning-month";

describe("planning-month (feature 010)", () => {
  it("converte uma data no mês do planejamento (dia 1)", () => {
    expect(toPlanningMonth("2026-11-13")).toBe("2026-11-01");
    expect(toPlanningMonth("2026-12-31")).toBe("2026-12-01");
  });

  it("calcula o mês atual no fuso de São Paulo", () => {
    // 02:30 UTC de 1º de dezembro ainda é 30 de novembro em São Paulo (UTC−3)
    expect(getCurrentPlanningMonth(new Date("2026-12-01T02:30:00Z"))).toBe("2026-11-01");
    expect(getCurrentPlanningMonth(new Date("2026-12-01T03:30:00Z"))).toBe("2026-12-01");
  });

  it("identifica meses fechados", () => {
    expect(isClosedMonth("2026-10-01", "2026-11-01")).toBe(true);
    expect(isClosedMonth("2025-12-01", "2026-01-01")).toBe(true);
    expect(isClosedMonth("2026-11-01", "2026-11-01")).toBe(false);
  });

  it("formata o mês no idioma", () => {
    expect(formatPlanningMonth("2026-11-01", "pt-BR")).toBe("Novembro de 2026");
    expect(formatPlanningMonth("2026-11-01", "en-US")).toBe("November 2026");
  });

  it("dá o nome do mês para o meio de uma frase", () => {
    expect(monthInSentence("2026-12-01", "pt-BR")).toBe("dezembro");
    expect(monthInSentence("2026-12-01", "en-US")).toBe("December");
    expect(lowerFirstInSentence("Novembro de 2026", "pt-BR")).toBe("novembro de 2026");
    expect(lowerFirstInSentence("November 2026", "en-US")).toBe("November 2026");
  });
});

describe("listMonthsDescending (feature 009)", () => {
  it("lista os meses do mais recente ao mais antigo, inclusive os pulados", () => {
    expect(listMonthsDescending("2026-09-01", "2026-11-01")).toEqual([
      "2026-11-01",
      "2026-10-01",
      "2026-09-01",
    ]);
  });

  it("atravessa a virada do ano", () => {
    expect(listMonthsDescending("2025-12-01", "2026-01-01")).toEqual(["2026-01-01", "2025-12-01"]);
  });

  it("com o mesmo mês devolve só ele", () => {
    expect(listMonthsDescending("2026-11-01", "2026-11-01")).toEqual(["2026-11-01"]);
  });
});

describe("getPreviousPlanningMonth (feature 012)", () => {
  it("devolve o mês anterior", () => {
    expect(getPreviousPlanningMonth("2026-11-01")).toBe("2026-10-01");
  });

  it("atravessa a virada do ano", () => {
    expect(getPreviousPlanningMonth("2026-01-01")).toBe("2025-12-01");
  });
});
