import { describe, expect, it } from "vitest";
import {
  computeCoupleSettlement,
  getExcessCents,
  type SettlementPerson,
} from "@/lib/couple-settlement";

// Spec 025 (FR-016 a FR-019, SC-003): cálculo do acerto, ao centavo.

const person = (
  userId: string,
  percent: number,
  limitCents: number,
  spentCents: number,
): SettlementPerson => ({ userId, firstName: userId, percent, limitCents, spentCents });

describe("computeCoupleSettlement", () => {
  it("só uma pessoa passou: o outro deve o excedente × a própria porcentagem", () => {
    // Ana 60% (limite 1800), Bruno 40% (limite 1200) gastou 2500 → excesso 1300; Ana deve 780
    const result = computeCoupleSettlement(
      person("ana", 60, 180_000, 0),
      person("bruno", 40, 120_000, 250_000),
    );
    expect(result).toMatchObject({ kind: "debt", debtorId: "ana", creditorId: "bruno", amountCents: 78_000 });
  });

  it("o devedor pode ser quem tem a menor parte", () => {
    // Ana passou 1300 além; Bruno (40%) deve 520
    const result = computeCoupleSettlement(
      person("ana", 60, 180_000, 310_000),
      person("bruno", 40, 120_000, 0),
    );
    expect(result).toMatchObject({ kind: "debt", debtorId: "bruno", creditorId: "ana", amountCents: 52_000 });
  });

  it("as duas passaram: compensa e o devedor paga a diferença", () => {
    // Bruno passou 1300 → Ana deve 780. Ana passou 350 → Bruno deve 140. Diferença: 640
    const result = computeCoupleSettlement(
      person("ana", 60, 180_000, 215_000),
      person("bruno", 40, 120_000, 250_000),
    );
    expect(result).toMatchObject({ kind: "debt", debtorId: "ana", creditorId: "bruno", amountCents: 64_000 });
    if (result.kind !== "debt") throw new Error("esperava debt");
    expect(result.lines).toEqual([
      { fromUserId: "ana", toUserId: "bruno", excessCents: 130_000, owedCents: 78_000 },
      { fromUserId: "bruno", toUserId: "ana", excessCents: 35_000, owedCents: 14_000 },
    ]);
  });

  it("ninguém passou: sem acerto", () => {
    expect(
      computeCoupleSettlement(person("ana", 60, 180_000, 100_000), person("bruno", 40, 120_000, 120_000)),
    ).toEqual({ kind: "none" });
  });

  it("gasto igual à parte não gera excesso", () => {
    expect(getExcessCents({ limitCents: 5000, spentCents: 5000 })).toBe(0);
    expect(getExcessCents({ limitCents: 5000, spentCents: 4000 })).toBe(0);
    expect(getExcessCents({ limitCents: 5000, spentCents: 5001 })).toBe(1);
  });

  it("valores que se anulam: acerto zerado", () => {
    // 50/50, os dois passaram o mesmo valor: cada um deve 500 ao outro
    const result = computeCoupleSettlement(
      person("ana", 50, 10_000, 11_000),
      person("bruno", 50, 10_000, 11_000),
    );
    expect(result.kind).toBe("zeroed");
    if (result.kind !== "zeroed") throw new Error("esperava zeroed");
    expect(result.lines).toHaveLength(2);
  });

  it("parte 0%: todo gasto da pessoa é excesso e a outra (100%) deve o valor inteiro", () => {
    // Bruno tem 0% (limite 0) e pagou 100,00; Ana (100%) deve tudo
    const result = computeCoupleSettlement(
      person("ana", 100, 50_000, 0),
      person("bruno", 0, 0, 10_000),
    );
    expect(result).toMatchObject({ kind: "debt", debtorId: "ana", creditorId: "bruno", amountCents: 10_000 });
  });

  it("parte 0% como devedora: não deve nada", () => {
    // Ana (0%) não deve nada a Bruno, que passou da parte dele
    const result = computeCoupleSettlement(
      person("ana", 0, 0, 0),
      person("bruno", 100, 10_000, 15_000),
    );
    expect(result).toMatchObject({ kind: "zeroed" });
  });

  it("arredonda meio centavo para cima", () => {
    // 5 centavos de excesso × 50% = 2,5 → 3
    const result = computeCoupleSettlement(
      person("ana", 50, 10_000, 0),
      person("bruno", 50, 10_000, 10_005),
    );
    expect(result).toMatchObject({ kind: "debt", debtorId: "ana", amountCents: 3 });
  });

  it("arredonda para baixo abaixo de meio centavo", () => {
    // 3 centavos × 33% = 0,99 → 1; 1 centavo × 33% = 0,33 → 0 (zero não gera dívida)
    expect(
      computeCoupleSettlement(person("ana", 33, 0, 0), person("bruno", 67, 0, 3)),
    ).toMatchObject({ kind: "debt", amountCents: 1 });
    expect(
      computeCoupleSettlement(person("ana", 33, 0, 0), person("bruno", 67, 0, 1)),
    ).toMatchObject({ kind: "zeroed" });
  });
});
