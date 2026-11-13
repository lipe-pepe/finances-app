import { describe, expect, it } from "vitest";
import { CURRENCIES, DEFAULT_CURRENCY, currencySchema } from "@/lib/currency";

describe("currency", () => {
  it("lista as cinco moedas na ordem de exibição, com BRL como padrão", () => {
    expect(CURRENCIES).toEqual(["BRL", "USD", "CAD", "GBP", "EUR"]);
    expect(DEFAULT_CURRENCY).toBe("BRL");
  });

  it.each(CURRENCIES)("aceita %s", (currency) => {
    expect(currencySchema.parse(currency)).toBe(currency);
  });

  it.each(["JPY", "", null, "brl"])("rejeita %s com a chave de erro", (value) => {
    const result = currencySchema.safeParse(value);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("validation.currencyInvalid");
  });
});
