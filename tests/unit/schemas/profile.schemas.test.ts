import { describe, expect, it } from "vitest";
import { profileSchema } from "@/features/profile/schemas";

function errorsOf(input: unknown) {
  const result = profileSchema.safeParse(input);
  return result.success ? null : result.error.issues.map((issue) => issue.message);
}

describe("profileSchema", () => {
  it("remove espaços e transforma sobrenome vazio em null", () => {
    expect(profileSchema.parse({ firstName: " Ana ", lastName: "" })).toEqual({
      firstName: "Ana",
      lastName: null,
    });
  });

  it("aceita hífens, apóstrofos e acentos", () => {
    expect(profileSchema.parse({ firstName: "Ana-Clara", lastName: "D'Ávila" })).toEqual({
      firstName: "Ana-Clara",
      lastName: "D'Ávila",
    });
  });

  it("exige o nome", () => {
    expect(errorsOf({ firstName: "", lastName: "" })).toEqual(["validation.nameRequired"]);
    expect(errorsOf({ firstName: "   ", lastName: "" })).toEqual(["validation.nameRequired"]);
  });

  it("limita nome e sobrenome a 50 caracteres", () => {
    expect(errorsOf({ firstName: "a".repeat(51), lastName: "" })).toEqual([
      "validation.maxLength",
    ]);
    expect(errorsOf({ firstName: "a".repeat(50), lastName: "" })).toBeNull();
    expect(errorsOf({ firstName: "Ana", lastName: "b".repeat(51) })).toEqual([
      "validation.maxLength",
    ]);
  });

  it("descarta o email (FR-017)", () => {
    const data = profileSchema.parse({ firstName: "Ana", lastName: "", email: "outro@x.com" });
    expect(data).not.toHaveProperty("email");
  });

  it("aceita uma cor válida, recusa uma inválida e trata a ausente como undefined (feature 013)", () => {
    expect(profileSchema.parse({ firstName: "Ana", lastName: "", color: "green" }).color).toBe("green");
    expect(profileSchema.parse({ firstName: "Ana", lastName: "" }).color).toBeUndefined();
    const result = profileSchema.safeParse({ firstName: "Ana", lastName: "", color: "grey" });
    expect(!result.success && result.error.issues[0].message).toBe("validation.colorInvalid");
  });
});
