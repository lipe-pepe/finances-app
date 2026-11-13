import { describe, expect, it } from "vitest";
import { parseAmountToCents } from "@/lib/money";
import { calculatePlannedCents, getGoalsPercentage, isOverBudget } from "@/lib/planning";
import { overBudgetMessage, sectionName, sectionTotalLabel, tabName } from "@/lib/planning-labels";
import { PLANNING_TABS, buildPlanningTabUrl, parsePlanningTab } from "@/lib/planning-tab";
import { getTestTranslator } from "../../setup/i18n";

const pt = getTestTranslator();

// Teste unitário rastreável à spec specs/002-planning-tabs/spec.md (Princípio II).

function cents(value: string): number {
  const result = parseAmountToCents(value, "pt-BR");
  if (result === null) throw new Error(`Valor inválido no teste: ${value}`);
  return result;
}

describe("Spec 002 — US1: navegação por abas", () => {
  it("cenário 1 / FR-001: três abas na ordem Receita, Momento Presente, Momento Futuro", () => {
    expect(PLANNING_TABS.map((tab) => tabName(pt, tab))).toEqual([
      "Receita",
      "Momento Presente",
      "Momento Futuro",
    ]);
  });

  it("cenário 1 / FR-006: sem aba no endereço, abre em Receita", () => {
    expect(tabName(pt, parsePlanningTab(undefined))).toBe("Receita");
  });

  it("cenários 7 e 8 / FR-006: a aba do endereço é respeitada ao recarregar ou abrir link", () => {
    expect(tabName(pt, parsePlanningTab("future"))).toBe("Momento Futuro");
    expect(tabName(pt, parsePlanningTab("present"))).toBe("Momento Presente");
  });

  it("edge case: aba inválida no endereço abre Receita", () => {
    expect(tabName(pt, parsePlanningTab("xyz"))).toBe("Receita");
  });

  it("FR-006a: o endereço da aba Receita é o endereço limpo", () => {
    expect(buildPlanningTabUrl("income")).toBe("/planning");
    expect(buildPlanningTabUrl(parsePlanningTab(buildPlanningTabUrl("future").split("=")[1]))).toBe(
      "/planning?tab=future",
    );
  });
});

describe("Spec 002 — US2: novos nomes", () => {
  it("cenário 1 / FR-010: slider em 70% → 'Momento Presente 70%' e 'Momento Futuro 30%'", () => {
    expect(`${sectionName(pt, "expenses")} 70%`).toBe("Momento Presente 70%");
    expect(`${sectionName(pt, "goals")} ${getGoalsPercentage(70)}%`).toBe("Momento Futuro 30%");
  });

  it("cenários 2 e 3 / FR-011: totais com os novos nomes", () => {
    expect(sectionTotalLabel(pt, "expenses")).toBe("Total do Momento Presente");
    expect(sectionTotalLabel(pt, "goals")).toBe("Total do Momento Futuro");
  });

  it("cenários 4 e 5 / FR-012: mensagens de alerta com os novos nomes", () => {
    expect(overBudgetMessage(pt, "expenses", cents("100,00"))).toBe(
      "O Momento Presente excede o planejado em R$ 100,00",
    );
    expect(overBudgetMessage(pt, "goals", cents("100,00"))).toBe(
      "O Momento Futuro excede o planejado em R$ 100,00",
    );
  });
});

describe("Spec 002 — US3: indicador de alerta na aba", () => {
  const revenue = cents("4.000,00");

  it("R$ 2.100,00 no Momento Presente com 50% → aba sinalizada", () => {
    expect(isOverBudget(cents("2.100,00"), calculatePlannedCents(revenue, 50))).toBe(true);
  });

  it("cenário 4: soma igual ao planejado (R$ 2.000,00) → sem indicador", () => {
    expect(isOverBudget(cents("2.000,00"), calculatePlannedCents(revenue, 50))).toBe(false);
  });

  it("cenário 2: mover o slider para 55% remove o indicador", () => {
    expect(isOverBudget(cents("2.100,00"), calculatePlannedCents(revenue, 55))).toBe(false);
  });
});
