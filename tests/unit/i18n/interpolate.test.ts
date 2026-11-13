import { describe, expect, it } from "vitest";
import { interpolate } from "@/i18n/interpolate";

describe("interpolate", () => {
  it("troca os placeholders pelos valores", () => {
    expect(interpolate("Acima do limite em {amount}", { amount: "R$ 10,00" })).toBe(
      "Acima do limite em R$ 10,00",
    );
    expect(interpolate("{a} e {b} e {a}", { a: 1, b: "dois" })).toBe("1 e dois e 1");
  });

  it("mantém placeholders sem valor e textos sem valores", () => {
    expect(interpolate("Olá {name}", {})).toBe("Olá {name}");
    expect(interpolate("Sem nada")).toBe("Sem nada");
  });
});
