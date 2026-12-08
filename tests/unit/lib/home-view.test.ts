import { describe, expect, it } from "vitest";
import { COUPLE_PLANNING_PATH, PERSONAL_PLANNING_PATH, PLANNING_PATH } from "@/lib/app-routes";
import { parseHomeView, resolveIndividualPlanHref } from "@/lib/home-view";

// Aba inicial da Home e destino do Planejar da aba Individual (feature 015, FR-001 a FR-003)

describe("parseHomeView", () => {
  it("um ?view= válido vale, com ou sem casal", () => {
    expect(parseHomeView("couple", false)).toBe("couple");
    expect(parseHomeView("individual", true)).toBe("individual");
    expect(parseHomeView("individual", false)).toBe("individual");
    expect(parseHomeView("couple", true)).toBe("couple");
  });

  it("sem ?view=, abre no Casal para quem tem casal", () => {
    expect(parseHomeView(undefined, true)).toBe("couple");
  });

  it("sem ?view=, abre no Individual para quem não tem casal", () => {
    expect(parseHomeView(undefined, false)).toBe("individual");
  });

  it("valor inválido cai no padrão pela existência do casal", () => {
    expect(parseHomeView("outra", true)).toBe("couple");
    expect(parseHomeView("outra", false)).toBe("individual");
    expect(parseHomeView(["couple"], false)).toBe("individual");
    expect(parseHomeView(["individual"], true)).toBe("couple");
  });
});

describe("resolveIndividualPlanHref", () => {
  it("sem casal, leva ao fluxo individual", () => {
    expect(resolveIndividualPlanHref({ hasCouple: false })).toBe(PERSONAL_PLANNING_PATH);
  });

  it("com casal ainda não confirmado, leva ao fluxo do casal", () => {
    expect(resolveIndividualPlanHref({ hasCouple: true, coupleConfirmed: false })).toBe(COUPLE_PLANNING_PATH);
  });

  it("com casal confirmado, leva à página Planejamento", () => {
    expect(resolveIndividualPlanHref({ hasCouple: true, coupleConfirmed: true })).toBe(`${PLANNING_PATH}?view=individual`);
  });
});
