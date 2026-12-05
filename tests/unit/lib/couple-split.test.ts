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

// Divisão do casal (feature 020): o planejado é dividido pelos pesos; a sobra e o excesso, pela renda
describe("splitCouplePlanning com pesos", () => {
  const base = { first: { incomeCents: 600_000 }, second: { incomeCents: 400_000 }, plannedCents: 300_001 };

  it("sem peso, o resultado é igual ao proporcional (SC-004)", () => {
    const withWeights = splitCouplePlanning({
      ...base,
      first: { ...base.first, weight: 600_000 },
      second: { ...base.second, weight: 400_000 },
    });
    expect(withWeights).toEqual(splitCouplePlanning(base));
  });

  it("meio a meio: 50% para cada, a sobra do centavo com o segundo", () => {
    const split = splitCouplePlanning({
      ...base,
      first: { ...base.first, weight: 1 },
      second: { ...base.second, weight: 1 },
    });
    expect(split.first.percent).toBe(50);
    expect(split.second.percent).toBe(50);
    expect(split.first.shareCents).toBe(150_001);
    expect(split.second.shareCents).toBe(150_000);
    expect(split.first.shareCents + split.second.shareCents).toBe(300_001);
    // A sobra continua pela renda de cada um
    expect(split.first.remainingCents).toBe(600_000 - 150_001);
  });

  it("personalizado 70/30 e 0/100", () => {
    const seventy = splitCouplePlanning({
      ...base,
      first: { ...base.first, weight: 70 },
      second: { ...base.second, weight: 30 },
    });
    expect([seventy.first.percent, seventy.second.percent]).toEqual([70, 30]);
    expect(seventy.first.shareCents + seventy.second.shareCents).toBe(300_001);

    const all = splitCouplePlanning({
      ...base,
      first: { ...base.first, weight: 0 },
      second: { ...base.second, weight: 100 },
    });
    expect(all.first).toMatchObject({ percent: 0, shareCents: 0 });
    expect(all.second).toMatchObject({ percent: 100, shareCents: 300_001 });
  });

  it("com renda zero, os pesos ainda dividem; o excesso segue a renda", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 0, weight: 1 },
      second: { incomeCents: 0, weight: 1 },
      plannedCents: 1_000,
    });
    expect(split.first.shareCents + split.second.shareCents).toBe(1_000);
    expect(split.excessCents).toBe(1_000);
  });
});
