import { describe, expect, it } from "vitest";
import {
  COUPLE_PLAN_TABS,
  buildCouplePlanTabUrl,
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

describe("buildCouplePlanTabUrl", () => {
  it("remove o parâmetro para o Momento Presente", () => {
    expect(buildCouplePlanTabUrl("present")).toBe("/planning/couple");
  });

  it("inclui o parâmetro tab para o Momento Futuro", () => {
    expect(buildCouplePlanTabUrl("future")).toBe("/planning/couple?tab=future");
  });
});

describe("COUPLE_PLAN_TABS", () => {
  it("tem só Momento Presente e Momento Futuro, nessa ordem", () => {
    expect(COUPLE_PLAN_TABS).toEqual(["present", "future"]);
  });
});
