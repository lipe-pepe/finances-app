import { describe, expect, it } from "vitest";
import { coupleSplitSchema } from "@/features/couple-settings/schemas";

// Formulário "Divisão do casal" (feature 020, FR-017, FR-020 e FR-022): validado no cliente e no servidor
describe("coupleSplitSchema", () => {
  it.each(["equal", "proportional"] as const)("aceita %s sem porcentagem", (mode) => {
    expect(coupleSplitSchema.safeParse({ mode }).success).toBe(true);
  });

  it.each([0, 50, 70, 100])("aceita personalizado com %i%%", (leftPercent) => {
    expect(coupleSplitSchema.safeParse({ mode: "custom", leftPercent }).success).toBe(true);
  });

  it("exige a porcentagem no personalizado", () => {
    const result = coupleSplitSchema.safeParse({ mode: "custom" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      path: ["leftPercent"],
      message: "validation.splitPercentInvalid",
    });
  });

  it.each([101, -1, 50.5, Number.NaN, "50"])("rejeita a porcentagem %s", (leftPercent) => {
    expect(coupleSplitSchema.safeParse({ mode: "custom", leftPercent }).success).toBe(false);
  });

  it("rejeita modo desconhecido", () => {
    const result = coupleSplitSchema.safeParse({ mode: "half" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("validation.splitModeInvalid");
  });

  it("ignora a porcentagem fora do personalizado (inclusive inválida)", () => {
    expect(coupleSplitSchema.safeParse({ mode: "equal", leftPercent: 70 }).success).toBe(true);
    expect(coupleSplitSchema.safeParse({ mode: "proportional", leftPercent: 500 }).success).toBe(true);
  });
});
