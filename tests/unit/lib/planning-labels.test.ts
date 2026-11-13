import { describe, expect, it } from "vitest";
import {
  incomeCountLabel,
  momentSummary,
  overBudgetMessage,
  sectionName,
  sectionTotalLabel,
  tabName,
} from "@/lib/planning-labels";
import { getTestTranslator } from "../../setup/i18n";

const pt = getTestTranslator();
const en = getTestTranslator({ locale: "en-US", currency: "EUR" });

describe("planning-labels", () => {
  it("nomeia as seções como Momento Presente e Momento Futuro", () => {
    expect(sectionName(pt, "expenses")).toBe("Momento Presente");
    expect(sectionName(pt, "goals")).toBe("Momento Futuro");
  });

  it("nomeia os totais das seções", () => {
    expect(sectionTotalLabel(pt, "expenses")).toBe("Total do Momento Presente");
    expect(sectionTotalLabel(pt, "goals")).toBe("Total do Momento Futuro");
  });

  it("monta a mensagem de alerta com o valor excedido", () => {
    expect(overBudgetMessage(pt, "expenses", 10000)).toBe(
      "O Momento Presente excede o planejado em R$ 100,00",
    );
    expect(overBudgetMessage(pt, "goals", 1)).toBe(
      "O Momento Futuro excede o planejado em R$ 0,01",
    );
  });

  it("nomeia as abas e o texto acessível do indicador", () => {
    expect([tabName(pt, "income"), tabName(pt, "present"), tabName(pt, "future")]).toEqual([
      "Receita",
      "Momento Presente",
      "Momento Futuro",
    ]);
    expect(pt.t("planning.tabAlertSr")).toBe(", com alerta");
  });

  it("não usa mais os nomes antigos", () => {
    const texts = [
      sectionName(pt, "expenses"),
      sectionName(pt, "goals"),
      overBudgetMessage(pt, "expenses", 1),
    ].join(" ");
    expect(texts).not.toMatch(/gastos essenciais|metas futuras/i);
  });

  it("conta os ganhos cadastrados no singular e no plural", () => {
    expect(incomeCountLabel(pt, 0)).toBe("Nenhum ganho cadastrado");
    expect(incomeCountLabel(pt, 1)).toBe("1 ganho cadastrado");
    expect(incomeCountLabel(pt, 2)).toBe("2 ganhos cadastrados");
  });

  it("define a frase de apoio do Planejamento", () => {
    expect(pt.t("planning.subtitle")).toBe(
      "Defina sua receita e divida entre o Momento Presente e o Momento Futuro.",
    );
  });

  it("monta os textos em inglês com a moeda configurada (feature 008)", () => {
    expect(tabName(en, "present")).toBe("Present Moment");
    expect(overBudgetMessage(en, "goals", 10000)).toBe(
      "The Future Moment exceeds the plan by €100.00",
    );
    expect(incomeCountLabel(en, 3)).toBe("3 incomes added");
    expect(momentSummary(en, "expenses", 50, 275000, 88)).toBe(
      "50% of income · expenses €2,750.00 (88%)",
    );
  });
});
