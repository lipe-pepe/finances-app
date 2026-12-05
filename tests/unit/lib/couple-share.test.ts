import { describe, expect, it } from "vitest";
import { getCoupleShare } from "@/lib/couple-share";

// Parte de cada pessoa nos gastos do casal (feature 015, FR-018 a FR-021)

describe("getCoupleShare", () => {
  it("divide cada balde pela renda: exemplo do US4 (rendas 9.000 e 6.000)", () => {
    const share = getCoupleShare({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      essentialsCents: 680_000,
      freeCents: 52_000,
      goalsCents: 350_000,
    });
    expect(share.first).toEqual({ essentialsCents: 408_000, freeCents: 31_200, goalsCents: 210_000 });
    expect(share.second).toEqual({ essentialsCents: 272_000, freeCents: 20_800, goalsCents: 140_000 });
  });

  it("as partes das duas pessoas somam exatamente cada balde, mesmo com centavos que não fecham", () => {
    const input = {
      first: { incomeCents: 100 },
      second: { incomeCents: 200 },
      essentialsCents: 1_001,
      freeCents: 7,
      goalsCents: 5,
    };
    const share = getCoupleShare(input);
    expect(share.first.essentialsCents + share.second.essentialsCents).toBe(1_001);
    expect(share.first.freeCents + share.second.freeCents).toBe(7);
    expect(share.first.goalsCents + share.second.goalsCents).toBe(5);
  });

  it("com renda total zero, divide 50/50 e a sobra do centavo fica com second", () => {
    const share = getCoupleShare({
      first: { incomeCents: 0 },
      second: { incomeCents: 0 },
      essentialsCents: 101,
      freeCents: 10,
      goalsCents: 3,
    });
    expect(share.first).toEqual({ essentialsCents: 50, freeCents: 5, goalsCents: 1 });
    expect(share.second).toEqual({ essentialsCents: 51, freeCents: 5, goalsCents: 2 });
  });

  it("balde zero dá zero para os dois", () => {
    const share = getCoupleShare({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      essentialsCents: 100_000,
      freeCents: 0,
      goalsCents: 0,
    });
    expect(share.first).toMatchObject({ freeCents: 0, goalsCents: 0 });
    expect(share.second).toMatchObject({ freeCents: 0, goalsCents: 0 });
  });

  it("mudar a renda de uma pessoa muda a parte das duas (FR-021)", () => {
    const base = { essentialsCents: 100_000, freeCents: 0, goalsCents: 0 };
    const before = getCoupleShare({ first: { incomeCents: 100 }, second: { incomeCents: 100 }, ...base });
    const after = getCoupleShare({ first: { incomeCents: 300 }, second: { incomeCents: 100 }, ...base });
    expect(before.first.essentialsCents).toBe(50_000);
    expect(after.first.essentialsCents).toBe(75_000);
    expect(after.second.essentialsCents).toBe(25_000);
  });
});

// Divisão do casal (feature 020): cada balde é dividido pelos pesos
describe("getCoupleShare com pesos", () => {
  it("personalizado 70/30 divide os três baldes e cada um fecha ao centavo", () => {
    const share = getCoupleShare({
      first: { incomeCents: 100_000, weight: 70 },
      second: { incomeCents: 900_000, weight: 30 },
      essentialsCents: 10_001,
      freeCents: 5_000,
      goalsCents: 3_333,
    });
    expect(share.first.freeCents).toBe(3_500);
    expect(share.second.freeCents).toBe(1_500);
    expect(share.first.essentialsCents + share.second.essentialsCents).toBe(10_001);
    expect(share.first.goalsCents + share.second.goalsCents).toBe(3_333);
  });
});
