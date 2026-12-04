import { describe, expect, it } from "vitest";
import { DEFAULT_SPLIT_RULE, getSplitWeights, type CoupleSplitRule } from "@/lib/couple-split-rule";

// Regra da divisão do casal (feature 020, research R7): transforma o modo em pesos por pessoa
const people = { firstId: "a", secondId: "b", firstIncomeCents: 600_000, secondIncomeCents: 400_000 };

describe("getSplitWeights", () => {
  it("proporcional usa as rendas", () => {
    expect(getSplitWeights(DEFAULT_SPLIT_RULE, people)).toEqual({ first: 600_000, second: 400_000 });
  });

  it("meio a meio dá pesos iguais, independentemente da renda", () => {
    const rule: CoupleSplitRule = { mode: "equal", customUserId: "a", customPercent: 70 };
    expect(getSplitWeights(rule, people)).toEqual({ first: 1, second: 1 });
  });

  it("personalizado dá p e 100 - p à pessoa dona da porcentagem", () => {
    const rule: CoupleSplitRule = { mode: "custom", customUserId: "a", customPercent: 70 };
    expect(getSplitWeights(rule, people)).toEqual({ first: 70, second: 30 });
  });

  it("personalizado segue a pessoa mesmo quando ela é a segunda (FR-023a)", () => {
    const rule: CoupleSplitRule = { mode: "custom", customUserId: "b", customPercent: 70 };
    expect(getSplitWeights(rule, people)).toEqual({ first: 30, second: 70 });
  });

  it("aceita os extremos 0 e 100", () => {
    expect(getSplitWeights({ mode: "custom", customUserId: "a", customPercent: 0 }, people)).toEqual({
      first: 0,
      second: 100,
    });
    expect(getSplitWeights({ mode: "custom", customUserId: "b", customPercent: 0 }, people)).toEqual({
      first: 100,
      second: 0,
    });
  });

  it("personalizado com pessoa fora do casal ou sem porcentagem cai no proporcional", () => {
    expect(getSplitWeights({ mode: "custom", customUserId: "c", customPercent: 70 }, people)).toEqual({
      first: 600_000,
      second: 400_000,
    });
    expect(getSplitWeights({ mode: "custom", customUserId: null, customPercent: null }, people)).toEqual({
      first: 600_000,
      second: 400_000,
    });
  });
});

describe("DEFAULT_SPLIT_RULE", () => {
  it("é proporcional, sem porcentagem lembrada (FR-019)", () => {
    expect(DEFAULT_SPLIT_RULE).toEqual({ mode: "proportional", customUserId: null, customPercent: null });
  });
});
