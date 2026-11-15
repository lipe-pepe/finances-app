import { describe, expect, it } from "vitest";
import {
  canOpenStep,
  resolveCouplePlanningStep,
  stepStatus,
  type CouplePlanningStepState,
} from "@/lib/couple-planning-step";

const NOTHING: CouplePlanningStepState = { incomeSaved: false, expensesSaved: false, confirmed: false };
const INCOME: CouplePlanningStepState = { ...NOTHING, incomeSaved: true };
const BOTH: CouplePlanningStepState = { ...INCOME, expensesSaved: true };
const CONFIRMED: CouplePlanningStepState = { ...BOTH, confirmed: true };

describe("resolveCouplePlanningStep", () => {
  it("sem nada salvo, abre a Receita", () => {
    expect(resolveCouplePlanningStep(NOTHING)).toBe("income");
  });
  it("com só a Receita salva, abre os Gastos", () => {
    expect(resolveCouplePlanningStep(INCOME)).toBe("expenses");
  });
  it("com as duas etapas salvas ou confirmado, abre a Revisão", () => {
    expect(resolveCouplePlanningStep(BOTH)).toBe("review");
    expect(resolveCouplePlanningStep(CONFIRMED)).toBe("review");
  });
});

describe("canOpenStep", () => {
  it("a Receita sempre abre", () => {
    for (const state of [NOTHING, INCOME, BOTH, CONFIRMED]) {
      expect(canOpenStep(state, "income")).toBe(true);
    }
  });
  it("os Gastos exigem a Receita salva", () => {
    expect(canOpenStep(NOTHING, "expenses")).toBe(false);
    expect(canOpenStep(INCOME, "expenses")).toBe(true);
    expect(canOpenStep(CONFIRMED, "expenses")).toBe(true);
  });
  it("a Revisão exige as duas etapas salvas (ou confirmado)", () => {
    expect(canOpenStep(NOTHING, "review")).toBe(false);
    expect(canOpenStep(INCOME, "review")).toBe(false);
    expect(canOpenStep(BOTH, "review")).toBe(true);
    expect(canOpenStep(CONFIRMED, "review")).toBe(true);
  });
});

describe("stepStatus", () => {
  it("marca a etapa atual", () => {
    expect(stepStatus(NOTHING, "income", "income")).toBe("current");
    expect(stepStatus(BOTH, "review", "review")).toBe("current");
  });
  it("etapas abertas e não atuais são concluídas; as fechadas são futuras", () => {
    expect(stepStatus(INCOME, "income", "expenses")).toBe("done");
    expect(stepStatus(INCOME, "review", "expenses")).toBe("upcoming");
    expect(stepStatus(NOTHING, "expenses", "income")).toBe("upcoming");
    expect(stepStatus(CONFIRMED, "expenses", "review")).toBe("done");
  });
});
