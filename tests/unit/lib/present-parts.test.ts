import { describe, expect, it } from "vitest";
import { calculatePlannedCents } from "@/lib/planning";
import {
  parsePresentPart,
  PRESENT_PARTS,
  buildPartSeries,
  getPartBarWidths,
  getPartCents,
  rescaleParts,
  splitFromThumbs,
  sumByPart,
  thumbsFromSplit,
  toPartPercentages,
  withTotalSeries,
  type PartPercentages,
} from "@/lib/present-parts";

const sum = (parts: PartPercentages) => parts.essentials + parts.free;

describe("present-parts", () => {
  it("tem as duas partes em ordem fixa (Educação saiu na feature 014)", () => {
    expect(PRESENT_PARTS).toEqual(["essentials", "free"]);
  });

  it("deriva Gastos Essenciais do Momento Presente", () => {
    expect(toPartPercentages(70, 5)).toEqual({ essentials: 65, free: 5 });
    expect(toPartPercentages(50, 0)).toEqual({ essentials: 50, free: 0 });
  });

  describe("rescaleParts", () => {
    const base = { essentials: 65, free: 5 };

    it("reajusta na proporção pelo maior resto", () => {
      expect(rescaleParts(base, 35)).toEqual({ essentials: 33, free: 2 });
    });

    it("não muda quando o total é o mesmo", () => {
      expect(rescaleParts(base, 70)).toEqual(base);
    });

    it("com total antigo zero, tudo vai para Gastos Essenciais", () => {
      expect(rescaleParts({ essentials: 0, free: 0 }, 40)).toEqual({ essentials: 40, free: 0 });
    });

    it("com novo total zero, tudo fica em zero", () => {
      expect(rescaleParts(base, 0)).toEqual({ essentials: 0, free: 0 });
    });

    it("a soma é sempre o novo total", () => {
      const splits = [base, { essentials: 1, free: 1 }, { essentials: 10, free: 33 }];
      for (const split of splits) {
        for (let total = 0; total <= 100; total += 1) {
          const result = rescaleParts(split, total);
          expect(sum(result)).toBe(total);
          expect(Object.values(result).every((value) => Number.isInteger(value) && value >= 0)).toBe(true);
        }
      }
    });
  });

  it("converte entre o thumb do slider e as partes", () => {
    expect(splitFromThumbs([60], 70)).toEqual({ essentials: 60, free: 10 });
    expect(thumbsFromSplit({ essentials: 60, free: 10 })).toEqual([60]);
    expect(splitFromThumbs([70], 70)).toEqual({ essentials: 70, free: 0 });
  });

  describe("getPartCents", () => {
    it("calcula o valor de cada parte", () => {
      expect(getPartCents(1_000_000, { essentials: 65, free: 5 })).toEqual({
        essentials: 650000,
        free: 50000,
      });
    });

    it("a soma fecha com o Momento Presente, com o resto em Livre", () => {
      const cents = getPartCents(33_333, { essentials: 33, free: 67 });
      expect(cents.essentials + cents.free).toBe(calculatePlannedCents(33_333, 100));
      expect(cents.essentials).toBe(calculatePlannedCents(33_333, 33));
    });
  });

  it("soma valores por parte", () => {
    expect(
      sumByPart([
        { part: "essentials", amountCents: 100 },
        { part: "essentials", amountCents: 50 },
        { part: "free", amountCents: 10 },
      ]),
    ).toEqual({ essentials: 150, free: 10 });
  });

  it("monta a série acumulada por parte", () => {
    const items = [
      { part: "essentials" as const, amountCents: 1000, spentOn: "2026-11-02" },
      { part: "free" as const, amountCents: 500, spentOn: "2026-11-03" },
      { part: "essentials" as const, amountCents: 200, spentOn: "2026-11-03" },
    ];
    const series = buildPartSeries(items, "2026-11-04");
    expect(series).toHaveLength(30);
    expect(series[0]).toEqual({ day: 1, essentials: 0, free: 0 });
    expect(series[2]).toEqual({ day: 3, essentials: 1200, free: 500 });
    expect(series[3]).toEqual({ day: 4, essentials: 1200, free: 500 });
    expect(series[4]).toEqual({ day: 5, essentials: null, free: null });
  });

  describe("getPartBarWidths", () => {
    it("proporção do gasto sobre o limite", () => {
      const widths = getPartBarWidths({ essentials: 120000, free: 5000 }, 700000);
      expect(widths.essentials).toBeCloseTo(17.14, 2);
      expect(widths.free).toBeCloseTo(0.71, 2);
    });

    it("acima do limite soma 100% mantendo a proporção", () => {
      const widths = getPartBarWidths({ essentials: 600, free: 400 }, 500);
      expect(widths.essentials + widths.free).toBeCloseTo(100, 5);
      expect(widths.essentials).toBeCloseTo(60, 5);
    });

    it("com limite zero e gasto, divide pela proporção dos gastos", () => {
      expect(getPartBarWidths({ essentials: 100, free: 100 }, 0)).toEqual({ essentials: 50, free: 50 });
    });

    it("sem gasto, tudo zero", () => {
      expect(getPartBarWidths({ essentials: 0, free: 0 }, 0)).toEqual({ essentials: 0, free: 0 });
    });
  });
});

describe("parsePresentPart (feature 008)", () => {
  it("aceita só as duas partes", () => {
    expect(parsePresentPart("free")).toBe("free");
    expect(parsePresentPart("education")).toBeNull();
    expect(parsePresentPart("Free")).toBeNull();
    expect(parsePresentPart(null)).toBeNull();
  });
});

describe("withTotalSeries (feature 017)", () => {
  it("soma essenciais e livre em cada ponto", () => {
    const result = withTotalSeries([
      { day: 1, essentials: 40000, free: 0 },
      { day: 2, essentials: 120000, free: 60000 },
    ]);
    expect(result.map((point) => point.total)).toEqual([40000, 180000]);
    expect(result[1]).toMatchObject({ day: 2, essentials: 120000, free: 60000 });
  });

  it("devolve null quando as duas partes são null", () => {
    expect(withTotalSeries([{ day: 3, essentials: null, free: null }])[0].total).toBeNull();
  });

  it("conta a parte null como 0 quando a outra é numérica", () => {
    expect(withTotalSeries([{ day: 3, essentials: null, free: 500 }])[0].total).toBe(500);
    expect(withTotalSeries([{ day: 3, essentials: 700, free: null }])[0].total).toBe(700);
  });
});
