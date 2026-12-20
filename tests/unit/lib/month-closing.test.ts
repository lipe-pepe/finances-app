import { describe, expect, it } from "vitest";
import {
  computeClosingResult,
  parseRequestedClosingMonth,
  pickInitialMonth,
  shouldOpenClosing,
} from "@/lib/month-closing";

// Spec 025 (FR-007, FR-023): resultado do mês e regra da faixa do começo do mês.

describe("computeClosingResult", () => {
  it("gastou menos que o planejado: saved", () => {
    expect(computeClosingResult({ plannedCents: 300_000, spentCents: 250_000 })).toEqual({
      kind: "saved",
      amountCents: 50_000,
      plannedCents: 300_000,
      spentCents: 250_000,
      usedPercent: 83,
    });
  });

  it("gastou exatamente o planejado: exact, sem valor", () => {
    expect(computeClosingResult({ plannedCents: 100_000, spentCents: 100_000 })).toMatchObject({
      kind: "exact",
      amountCents: 0,
      usedPercent: 100,
    });
  });

  it("gastou mais: over com o excesso", () => {
    expect(computeClosingResult({ plannedCents: 100_000, spentCents: 112_345 })).toMatchObject({
      kind: "over",
      amountCents: 12_345,
      usedPercent: 112,
    });
  });

  it("planejado zero: Usado nulo e qualquer gasto é além do planejado", () => {
    expect(computeClosingResult({ plannedCents: 0, spentCents: 500 })).toMatchObject({
      kind: "over",
      amountCents: 500,
      usedPercent: null,
    });
    expect(computeClosingResult({ plannedCents: 0, spentCents: 0 })).toMatchObject({
      kind: "exact",
      usedPercent: null,
    });
  });

  it("mês sem gasto: economizou o planejado inteiro", () => {
    expect(computeClosingResult({ plannedCents: 80_000, spentCents: 0 })).toMatchObject({
      kind: "saved",
      amountCents: 80_000,
      usedPercent: 0,
    });
  });

  it("arredonda o Usado ao inteiro mais próximo", () => {
    expect(computeClosingResult({ plannedCents: 3, spentCents: 1 }).usedPercent).toBe(33);
    expect(computeClosingResult({ plannedCents: 3, spentCents: 2 }).usedPercent).toBe(67);
  });
});

describe("shouldOpenClosing", () => {
  const flags = [true, false];
  const cases = flags.flatMap((previousConfirmed) =>
    flags.flatMap((currentConfirmed) =>
      flags.map((dismissed) => ({ previousConfirmed, currentConfirmed, dismissed })),
    ),
  );

  it.each(cases)("%o", (input) => {
    const expected = input.previousConfirmed && !input.currentConfirmed && !input.dismissed;
    expect(shouldOpenClosing(input)).toBe(expected);
  });

  it("só abre com anterior confirmado, atual não confirmado e sem dispensa", () => {
    const opening = cases.filter(shouldOpenClosing);
    expect(opening).toEqual([{ previousConfirmed: true, currentConfirmed: false, dismissed: false }]);
  });
});

describe("pickInitialMonth", () => {
  const months = { previousMonth: "2026-11-01", currentMonth: "2026-12-01" };

  it("com o Fechamento automático abre o mês anterior", () => {
    expect(pickInitialMonth({ autoClosing: true, ...months })).toBe("2026-11-01");
  });

  it("sem o automático abre o mês corrente", () => {
    expect(pickInitialMonth({ autoClosing: false, ...months })).toBe("2026-12-01");
  });
});

// Feature 026: ?month=YYYY-MM da Home, aberto pelo botão "Ver fechamento" dos emails
describe("parseRequestedClosingMonth", () => {
  const months = ["2026-12-01", "2026-11-01", "2026-10-01"];

  it("mês fechado da lista → dia 1", () => {
    expect(parseRequestedClosingMonth("2026-11", months, "2026-12-01")).toBe("2026-11-01");
  });

  it.each(["2026-12", "2027-01", "2026-09", "2026-13", "2026-1", "novembro", "2026-11-01", ""])(
    "ignora %s (corrente, futuro, fora da lista ou inválido)",
    (value) => {
      expect(parseRequestedClosingMonth(value, months, "2026-12-01")).toBeNull();
    },
  );

  it("ausente ou repetido → ignorado", () => {
    expect(parseRequestedClosingMonth(undefined, months, "2026-12-01")).toBeNull();
    expect(parseRequestedClosingMonth(["2026-11", "2026-10"], months, "2026-12-01")).toBeNull();
  });
});
