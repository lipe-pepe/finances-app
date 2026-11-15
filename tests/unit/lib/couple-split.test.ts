import { describe, expect, it } from "vitest";
import { splitCouplePlanning } from "@/lib/couple-split";
import { MAX_AMOUNT_CENTS } from "@/lib/money";

describe("splitCouplePlanning", () => {
  it("divide o planejado pela proporção da renda (exemplo do design)", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      plannedCents: 1_082_000,
    });
    expect(split.incomeTotalCents).toBe(1_500_000);
    expect(split.first).toEqual({ percent: 60, shareCents: 649_200, remainingCents: 250_800 });
    expect(split.second).toEqual({ percent: 40, shareCents: 432_800, remainingCents: 167_200 });
    expect(split.excessCents).toBe(0);
  });

  it("fecha os centavos: as partes somam exatamente o planejado e a sobra fica com o segundo", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 100_000 },
      second: { incomeCents: 200_000 },
      plannedCents: 100_001,
    });
    expect(split.first.shareCents + split.second.shareCents).toBe(100_001);
    expect(split.first.shareCents).toBe(33_334);
    expect(split.second.shareCents).toBe(66_667);
  });

  it("as porcentagens somam 100", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 100_000 },
      second: { incomeCents: 200_000 },
      plannedCents: 0,
    });
    expect(split.first.percent).toBe(33);
    expect(split.second.percent).toBe(67);
    expect(split.first.percent + split.second.percent).toBe(100);
  });

  it("quem não tem renda fica com 0% e a outra pessoa cobre tudo", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 0 },
      second: { incomeCents: 500_000 },
      plannedCents: 300_000,
    });
    expect(split.first).toEqual({ percent: 0, shareCents: 0, remainingCents: 0 });
    expect(split.second).toEqual({ percent: 100, shareCents: 300_000, remainingCents: 200_000 });
  });

  it("sem renda nenhuma devolve 0% e partes zeradas", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 0 },
      second: { incomeCents: 0 },
      plannedCents: 100_000,
    });
    expect(split.first).toEqual({ percent: 0, shareCents: 0, remainingCents: 0 });
    expect(split.second).toEqual({ percent: 0, shareCents: 0, remainingCents: 0 });
    expect(split.incomeTotalCents).toBe(0);
    expect(split.excessCents).toBe(100_000);
  });

  it("planejado acima da renda: excedente e restante negativo", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 100_000 },
      second: { incomeCents: 100_000 },
      plannedCents: 250_000,
    });
    expect(split.excessCents).toBe(50_000);
    expect(split.first.shareCents).toBe(125_000);
    expect(split.first.remainingCents).toBe(-25_000);
    expect(split.second.remainingCents).toBe(-25_000);
  });

  it("não perde precisão perto do valor máximo", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: MAX_AMOUNT_CENTS },
      second: { incomeCents: MAX_AMOUNT_CENTS - 1 },
      plannedCents: MAX_AMOUNT_CENTS * 2 - 1,
    });
    expect(split.first.shareCents + split.second.shareCents).toBe(MAX_AMOUNT_CENTS * 2 - 1);
    expect(split.first.remainingCents).toBe(0);
    expect(split.second.remainingCents).toBe(0);
    expect(split.excessCents).toBe(0);
  });
});
