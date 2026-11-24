import { describe, expect, it } from "vitest";
import {
  COUPLE_CHART_VIEWS,
  buildCoupleChartViewUrl,
  parseCoupleChartView,
} from "@/lib/couple-chart-view";

// Visão do gráfico do Controle do casal no endereço (feature 017, FR-007 e FR-010)

describe("parseCoupleChartView", () => {
  it("ausente, people, inválido e array abrem Quem gastou", () => {
    expect(parseCoupleChartView(undefined)).toBe("people");
    expect(parseCoupleChartView("people")).toBe("people");
    expect(parseCoupleChartView("outra")).toBe("people");
    expect(parseCoupleChartView(["type"])).toBe("people");
  });

  it("type abre Tipo de gasto", () => {
    expect(parseCoupleChartView("type")).toBe("type");
  });

  it("tem as duas visões, com people primeiro", () => {
    expect([...COUPLE_CHART_VIEWS]).toEqual(["people", "type"]);
  });
});

describe("buildCoupleChartViewUrl", () => {
  it("people usa o endereço limpo e type acrescenta ?chart=type", () => {
    expect(buildCoupleChartViewUrl("people")).toBe("/control/couple");
    expect(buildCoupleChartViewUrl("type")).toBe("/control/couple?chart=type");
  });
});
