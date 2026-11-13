import { describe, expect, it } from "vitest";
import { z } from "zod";
import { amountSchema, createAmountSchema, nameSchema } from "@/lib/validation";
import { validationError } from "@/lib/action-result";

describe("nameSchema", () => {
  it("remove espaços nas pontas", () => {
    expect(nameSchema.parse("  Salário  ")).toBe("Salário");
  });

  it("exige nome não vazio", () => {
    expect(nameSchema.safeParse("   ").success).toBe(false);
  });

  it("aceita até 100 caracteres", () => {
    expect(nameSchema.safeParse("a".repeat(100)).success).toBe(true);
    expect(nameSchema.safeParse("a".repeat(101)).success).toBe(false);
  });
});

describe("amountSchema", () => {
  it.each([
    ["1.250,50", 125050],
    ["1250.50", 125050],
    ["999.999.999,99", 99_999_999_999],
    ["0,01", 1],
  ])("converte %s em %i centavos", (input, cents) => {
    expect(amountSchema.parse(input)).toBe(cents);
  });

  it.each([
    ["", "validation.amountRequired"],
    ["0", "validation.amountPositive"],
    ["0,00", "validation.amountPositive"],
    ["-5", "validation.amountInvalid"],
    ["1,234", "validation.amountInvalid"],
    ["abc", "validation.amountInvalid"],
    ["1.000.000.000,00", "validation.amountMax"],
  ])("rejeita %j", (input, message) => {
    const result = amountSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });
});

describe("validationError", () => {
  it("agrupa as mensagens por campo", () => {
    const schema = z.object({ name: nameSchema, amount: amountSchema });
    const result = schema.safeParse({ name: "", amount: "0" });
    expect(result.success).toBe(false);
    const error = validationError(result.error!);
    expect(error).toEqual({
      ok: false,
      error: {
        code: "VALIDATION",
        fieldErrors: {
          name: ["validation.nameRequired"],
          amount: ["validation.amountPositive"],
        },
      },
    });
  });
});

describe("createAmountSchema por idioma (feature 008, research R6)", () => {
  it("en-US aceita o formato americano", () => {
    expect(createAmountSchema("en-US").parse("1,234.56")).toBe(123456);
    expect(createAmountSchema("en-US").parse("$10")).toBe(1000);
  });

  it("pt-BR rejeita o formato americano com a chave de valor inválido", () => {
    const result = createAmountSchema("pt-BR").safeParse("1,234.56");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("validation.amountInvalid");
  });

  it("en-US rejeita o formato brasileiro", () => {
    const result = createAmountSchema("en-US").safeParse("1.234,56");
    expect(result.error?.issues[0].message).toBe("validation.amountInvalid");
  });

  it("as mensagens são chaves do dicionário", () => {
    expect(createAmountSchema("en-US").safeParse("0").error?.issues[0].message).toBe(
      "validation.amountPositive",
    );
    expect(nameSchema.safeParse("x".repeat(101)).error?.issues[0].message).toBe(
      "validation.nameMaxLength",
    );
  });
});
