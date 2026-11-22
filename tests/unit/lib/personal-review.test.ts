import { describe, expect, it } from "vitest";
import { calculatePlannedCents } from "@/lib/planning";
import { getPartCents, toPartPercentages } from "@/lib/present-parts";
import { getPersonalReview } from "@/lib/personal-review";

// Revisão do planejamento individual (feature 015, FR-012 e FR-013)

describe("getPersonalReview", () => {
  const base = {
    revenueCents: 500_000,
    presentPercentage: 70,
    freePercentage: 20,
    essentialsCents: 200_000,
    freeCents: 50_000,
    goalsCents: 100_000,
  };

  it("calcula reservado, planejado e restante de cada momento e parte (exemplo do quickstart)", () => {
    const review = getPersonalReview(base);
    expect(review.present).toEqual({ reservedCents: 350_000, plannedCents: 250_000, remainingCents: 100_000, excessCents: 0 });
    expect(review.essentials).toEqual({ reservedCents: 250_000, plannedCents: 200_000, remainingCents: 50_000, excessCents: 0 });
    expect(review.free).toEqual({ reservedCents: 100_000, plannedCents: 50_000, remainingCents: 50_000, excessCents: 0 });
    expect(review.future).toEqual({ reservedCents: 150_000, plannedCents: 100_000, remainingCents: 50_000, excessCents: 0 });
  });

  it("usa as mesmas funções do Planejamento para os valores reservados", () => {
    const review = getPersonalReview(base);
    const parts = getPartCents(base.revenueCents, toPartPercentages(70, 20));
    expect(review.present.reservedCents).toBe(calculatePlannedCents(base.revenueCents, 70));
    expect(review.essentials.reservedCents).toBe(parts.essentials);
    expect(review.free.reservedCents).toBe(parts.free);
    expect(review.future.reservedCents).toBe(calculatePlannedCents(base.revenueCents, 30));
  });

  it("planejado acima do reservado deixa o restante negativo e calcula o excesso", () => {
    const review = getPersonalReview({ ...base, essentialsCents: 300_000, freeCents: 120_000, goalsCents: 200_000 });
    expect(review.essentials).toMatchObject({ remainingCents: -50_000, excessCents: 50_000 });
    expect(review.free).toMatchObject({ remainingCents: -20_000, excessCents: 20_000 });
    // O Momento Presente soma as duas partes: 420.000 planejados contra 350.000 reservados
    expect(review.present).toEqual({ reservedCents: 350_000, plannedCents: 420_000, remainingCents: -70_000, excessCents: 70_000 });
    expect(review.future).toMatchObject({ remainingCents: -50_000, excessCents: 50_000 });
  });

  it("com receita zero, todos os reservados são zero", () => {
    const review = getPersonalReview({ ...base, revenueCents: 0 });
    for (const block of [review.present, review.essentials, review.free, review.future]) {
      expect(block.reservedCents).toBe(0);
    }
    expect(review.present.excessCents).toBe(250_000);
  });
});
