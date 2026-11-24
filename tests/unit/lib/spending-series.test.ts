import { describe, expect, it } from "vitest";
import { buildCumulativeSeriesByKey } from "@/lib/spending-series";

const item = (key: string, amountCents: number, spentOn: string) => ({ key, amountCents, spentOn });

describe("buildCumulativeSeriesByKey", () => {
  it("acumula por dia cada chave e para no mesmo dia para todas", () => {
    const series = buildCumulativeSeriesByKey(
      [item("a", 100, "2026-11-02"), item("a", 50, "2026-11-04"), item("b", 30, "2026-11-03")],
      ["a", "b"],
      "2026-11-05",
    );
    const lastShown = (key: string) => series[key].filter((p) => p.spentCents !== null).length;
    expect(lastShown("a")).toBe(5);
    expect(lastShown("b")).toBe(5);
    expect(series.a[1].spentCents).toBe(100);
    expect(series.a[3].spentCents).toBe(150);
    expect(series.b[2].spentCents).toBe(30);
    expect(series.a[5].spentCents).toBeNull();
  });

  it("o último dia exibido é o do gasto mais distante, quando passa de hoje", () => {
    const series = buildCumulativeSeriesByKey([item("a", 100, "2026-11-10")], ["a", "b"], "2026-11-05");
    expect(series.a[9].spentCents).toBe(100);
    expect(series.b[9].spentCents).toBe(0);
    expect(series.a[10].spentCents).toBeNull();
    expect(series.b[10].spentCents).toBeNull();
  });

  it("uma chave sem gastos fica em 0 até o último dia exibido", () => {
    const series = buildCumulativeSeriesByKey([item("a", 100, "2026-11-02")], ["a", "b"], "2026-11-04");
    expect(series.b.slice(0, 4).map((p) => p.spentCents)).toEqual([0, 0, 0, 0]);
    expect(series.b[4].spentCents).toBeNull();
  });
});
