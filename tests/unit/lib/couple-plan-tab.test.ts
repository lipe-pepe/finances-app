import { describe, expect, it } from "vitest";
import {
  COUPLE_PLAN_TABS,
  parseCouplePlanTab,
} from "@/lib/couple-plan-tab";

// Aba da página de Planejamento do casal (feature 016, FR-001 e FR-004)

describe("parseCouplePlanTab", () => {
  it("abre o Momento Presente quando não há aba no endereço", () => {
    expect(parseCouplePlanTab(undefined)).toBe("present");
    expect(parseCouplePlanTab("")).toBe("present");
  });

  it.each(["present", "future"] as const)("aceita %s", (tab) => {
    expect(parseCouplePlanTab(tab)).toBe(tab);
  });

  it.each([["xyz"], ["Future"], ["income"], [["future", "present"]], [["future"]]])(
    "trata %j como inválido e abre o Momento Presente",
    (value) => {
      expect(parseCouplePlanTab(value)).toBe("present");
    },
  );
});

describe("COUPLE_PLAN_TABS", () => {
  it("tem só Momento Presente e Momento Futuro, nessa ordem", () => {
    expect(COUPLE_PLAN_TABS).toEqual(["present", "future"]);
  });
});

// Feature 026 (T041): o botão "Registrar ganhos" do email do casal usa ?tab=income. A página do casal
// não tem a parte Receita, então o valor cai no Momento Presente em vez de quebrar.
describe("parseCouplePlanTab com ?tab=income (feature 026)", () => {
  it("abre o Momento Presente", () => {
    expect(parseCouplePlanTab("income")).toBe("present");
  });
});
