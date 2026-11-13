import { describe, expect, it } from "vitest";
import {
  partChartSummary,
  partEmptyMessage,
  partExcessMessage,
  partName,
  partOptionLabel,
  partPercentLabel,
  partPlannedLabel,
  partSplitValueText,
  partToggleLabel,
  partTotalLabel,
  presentTotalLabel,
  thumbLabel,
} from "@/lib/part-labels";
import { getTestTranslator } from "../../setup/i18n";

const pt = getTestTranslator();
const en = getTestTranslator({ locale: "en-US", currency: "USD" });

describe("part-labels", () => {
  it("nomeia as partes", () => {
    expect([partName(pt, "essentials"), partName(pt, "education"), partName(pt, "free")]).toEqual([
      "Gastos Essenciais",
      "Educação",
      "Livre",
    ]);
    expect(pt.t("parts.field")).toBe("Parte");
  });

  it("monta os textos da divisão", () => {
    expect(partPercentLabel(pt, "education", 5)).toBe("Educação · 5% da Receita");
    expect(presentTotalLabel(pt, 70, 700000)).toBe("70% da Receita · R$ 7.000,00");
    expect(thumbLabel(pt, "essentials", "education")).toBe(
      "Divisão entre Gastos Essenciais e Educação",
    );
    expect(partSplitValueText(pt, { essentials: 60, education: 5 })).toBe(
      "Gastos Essenciais 60%, Educação 5%",
    );
    expect(pt.t("parts.presentZeroHint")).toBe(
      "Defina a porcentagem do Momento Presente na aba Receita.",
    );
  });

  it("monta os textos de planejado e excesso", () => {
    expect(partPlannedLabel(pt, 40000, 50000)).toBe("Planejado R$ 400,00 de R$ 500,00");
    expect(partExcessMessage(pt, "education", 10000)).toBe(
      "Educação excede o valor da parte em R$ 100,00",
    );
  });

  it("monta o resumo do gráfico e o nome do botão da legenda", () => {
    expect(
      partChartSummary(pt, { part: "essentials", spentCents: 120000, limitCents: 600000 }),
    ).toBe("Gastos Essenciais: gasto acumulado de R$ 1.200,00 de um limite de R$ 6.000,00.");
    expect(partChartSummary(pt, { part: "free", spentCents: 60000, limitCents: 50000 })).toBe(
      "Livre: gasto acumulado de R$ 600,00 de um limite de R$ 500,00. Acima do limite.",
    );
    expect(partToggleLabel(pt, "education", 5, 10000)).toBe(
      "Educação, 5% da Receita, gasto R$ 100,00",
    );
  });

  it("monta os textos do seletor de parte, da lista vazia e do total (feature 007)", () => {
    expect(pt.t("parts.select")).toBe("Parte");
    expect(partOptionLabel(pt, "education", false)).toBe("Educação");
    expect(partOptionLabel(pt, "free", true)).toBe("Livre — excedida");
    expect(partEmptyMessage(pt, "education")).toBe("Nenhum gasto em Educação.");
    expect(partTotalLabel(pt, "essentials")).toBe("Total de Gastos Essenciais");
  });

  it("monta os textos em inglês com a moeda configurada (feature 008)", () => {
    expect(partName(en, "essentials")).toBe("Essentials");
    expect(presentTotalLabel(en, 70, 700000)).toBe("70% of Income · $7,000.00");
    expect(partExcessMessage(en, "free", 10000)).toBe("Free exceeds the part amount by $100.00");
    expect(partOptionLabel(en, "free", true)).toBe("Free — exceeded");
    expect(partEmptyMessage(en, "education")).toBe("No expenses in Education.");
  });
});
