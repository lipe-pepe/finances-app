import { describe, expect, it } from "vitest";
import { getCoupleLimits, getOverLimitAlerts } from "@/lib/couple-limits";

describe("getCoupleLimits", () => {
  it("divide o planejado pela renda (exemplo do design, FR-005)", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      plannedCents: 1_000_000,
    });
    expect(limits.togetherLimitCents).toBe(1_000_000);
    expect(limits.first).toEqual({ percent: 60, limitCents: 600_000 });
    expect(limits.second).toEqual({ percent: 40, limitCents: 400_000 });
  });

  it("os centavos que não fecham somam exatamente o planejado, com a sobra no segundo", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 100 },
      second: { incomeCents: 200 },
      plannedCents: 1001,
    });
    expect(limits.first.limitCents + limits.second.limitCents).toBe(1001);
    expect(limits.first.percent + limits.second.percent).toBe(100);
    expect(Number.isInteger(limits.first.percent)).toBe(true);
  });

  it("uma renda zero fica com 0% e limite 0", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 0 },
      second: { incomeCents: 500_000 },
      plannedCents: 300_000,
    });
    expect(limits.first).toEqual({ percent: 0, limitCents: 0 });
    expect(limits.second).toEqual({ percent: 100, limitCents: 300_000 });
  });

  it("rendas somando zero dividem 50/50", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 0 },
      second: { incomeCents: 0 },
      plannedCents: 1001,
    });
    expect(limits.first).toEqual({ percent: 50, limitCents: 500 });
    expect(limits.second).toEqual({ percent: 50, limitCents: 501 });
  });

  it("planejado zero zera todos os limites", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      plannedCents: 0,
    });
    expect(limits.togetherLimitCents).toBe(0);
    expect(limits.first.limitCents).toBe(0);
    expect(limits.second.limitCents).toBe(0);
  });
});

describe("getOverLimitAlerts", () => {
  const people = [
    { userId: "a", limitCents: 600_000 },
    { userId: "b", limitCents: 400_000 },
  ];

  it("avisa só quem gastou mais que o limite, com o excesso", () => {
    const alerts = getOverLimitAlerts(people, { a: 590_000, b: 455_000 });
    expect(alerts).toEqual([{ person: people[1], excessCents: 55_000 }]);
  });

  it("gasto igual ao limite não gera aviso", () => {
    expect(getOverLimitAlerts(people, { a: 600_000, b: 400_000 })).toEqual([]);
  });

  it("mantém a ordem recebida e trata quem não gastou como zero", () => {
    const alerts = getOverLimitAlerts(people, { a: 700_000, b: 500_000 });
    expect(alerts.map((alert) => alert.person.userId)).toEqual(["a", "b"]);
    expect(getOverLimitAlerts(people, {})).toEqual([]);
  });
});

// Divisão do casal (feature 020): os limites seguem os pesos
describe("getCoupleLimits com pesos", () => {
  it("meio a meio ignora a renda; personalizado usa a porcentagem; soma sempre o total", () => {
    const equal = getCoupleLimits({
      first: { incomeCents: 900_000, weight: 1 },
      second: { incomeCents: 100_000, weight: 1 },
      plannedCents: 10_001,
    });
    expect([equal.first.percent, equal.second.percent]).toEqual([50, 50]);
    expect(equal.first.limitCents + equal.second.limitCents).toBe(10_001);

    const custom = getCoupleLimits({
      first: { incomeCents: 900_000, weight: 30 },
      second: { incomeCents: 100_000, weight: 70 },
      plannedCents: 10_000,
    });
    expect(custom.first).toEqual({ percent: 30, limitCents: 3_000 });
    expect(custom.second).toEqual({ percent: 70, limitCents: 7_000 });
  });

  it("peso total zero divide 50/50 com a sobra em second", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 0 },
      second: { incomeCents: 0 },
      plannedCents: 1_001,
    });
    expect(limits.first).toEqual({ percent: 50, limitCents: 500 });
    expect(limits.second).toEqual({ percent: 50, limitCents: 501 });
  });
});
