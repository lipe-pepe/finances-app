import { describe, expect, it } from "vitest";
import {
  addWishToPlanningSchema,
  createWishSchema,
  createWishUpdateSchema,
  WISH_URL_MAX_LENGTH,
  wishUrlSchema,
} from "@/features/wishlist/schemas";

// Lista de desejos (feature 021): link (research R5), nome e valor (R6) e a ação de planejar

const WISH_ID = "11111111-1111-4111-8111-111111111111";

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues[0]?.message;
}

describe("wishUrlSchema", () => {
  it.each(["", "   "])("vazio (%j) vira null", (value) => {
    expect(wishUrlSchema.parse(value)).toBeNull();
  });

  it("mantém um link com https://", () => {
    expect(wishUrlSchema.parse("https://a.com/x")).toBe("https://a.com/x");
  });

  it("aceita http em maiúsculas", () => {
    expect(wishUrlSchema.safeParse("HTTP://a.com").success).toBe(true);
  });

  it("prefixa https:// quando não há protocolo", () => {
    expect(wishUrlSchema.parse("loja.exemplo/camisa")).toBe("https://loja.exemplo/camisa");
  });

  it("trata host com porta como endereço sem protocolo", () => {
    expect(wishUrlSchema.parse("loja.com:8080/x")).toBe("https://loja.com:8080/x");
  });

  it("remove os espaços nas pontas", () => {
    expect(wishUrlSchema.parse("  https://a.com  ")).toBe("https://a.com");
  });

  it.each(["javascript:alert(1)", "mailto:a@b.com", "ftp://a.com", "data:text/html,x"])(
    "recusa o esquema de %s",
    (value) => {
      const result = wishUrlSchema.safeParse(value);
      expect(result.success).toBe(false);
      expect(firstMessage(result)).toBe("wishlist.errors.urlInvalid");
    },
  );

  it("recusa um endereço sem ponto no host", () => {
    const result = wishUrlSchema.safeParse("semponto");
    expect(result.success).toBe(false);
    expect(firstMessage(result)).toBe("wishlist.errors.urlInvalid");
  });

  it(`recusa mais de ${WISH_URL_MAX_LENGTH} caracteres`, () => {
    const value = `https://a.com/${"x".repeat(WISH_URL_MAX_LENGTH)}`;
    const result = wishUrlSchema.safeParse(value);
    expect(result.success).toBe(false);
    expect(firstMessage(result)).toBe("wishlist.errors.urlTooLong");
  });
});

// Categoria válida dos casos abaixo (feature 022)
const CATEGORY_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

describe("createWishSchema", () => {
  const pt = createWishSchema("pt-BR");

  it("converte o valor no formato pt-BR para centavos", () => {
    const result = pt.parse({ scope: "individual", categoryId: CATEGORY_ID, name: "  Camisa  ", amount: "120,00" });
    expect(result).toMatchObject({ scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: 12000 });
  });

  it("converte o valor no formato en-US", () => {
    const en = createWishSchema("en-US");
    expect(en.parse({ scope: "couple", categoryId: CATEGORY_ID, name: "Shirt", amount: "120.00" }).amount).toBe(12000);
  });

  it("exige o nome", () => {
    const result = pt.safeParse({ scope: "individual", categoryId: CATEGORY_ID, name: "   ", amount: "10,00" });
    expect(firstMessage(result)).toBe("validation.nameRequired");
  });

  it("recusa nome com mais de 100 caracteres", () => {
    const result = pt.safeParse({ scope: "individual", categoryId: CATEGORY_ID, name: "a".repeat(101), amount: "10,00" });
    expect(firstMessage(result)).toBe("validation.nameMaxLength");
  });

  it("recusa valor zero", () => {
    const result = pt.safeParse({ scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "0" });
    expect(firstMessage(result)).toBe("validation.amountPositive");
  });

  it("só aceita os escopos individual e couple", () => {
    expect(pt.safeParse({ scope: "other", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00" }).success).toBe(false);
  });

  it("exige a categoria (feature 022, FR-022)", () => {
    const missing = pt.safeParse({ scope: "individual", name: "Camisa", amount: "1,00" });
    expect(firstMessage(missing)).toBe("validation.categoryRequired");
    const empty = pt.safeParse({ scope: "individual", categoryId: "", name: "Camisa", amount: "1,00" });
    expect(firstMessage(empty)).toBe("validation.categoryRequired");
    expect(pt.parse({ scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00" }).categoryId).toBe(
      CATEGORY_ID,
    );
  });

  it("a edição também exige a categoria", () => {
    const update = createWishUpdateSchema("pt-BR");
    const result = update.safeParse({ scope: "individual", id: CATEGORY_ID, name: "Camisa", amount: "1,00" });
    expect(firstMessage(result)).toBe("validation.categoryRequired");
  });

  it("normaliza o link e aceita a ausência dele", () => {
    expect(
      pt.parse({ scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00", url: "loja.com" }).url,
    ).toBe("https://loja.com");
    expect(pt.parse({ scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00" }).url).toBeUndefined();
  });
});

describe("addWishToPlanningSchema", () => {
  it("aceita um uuid e o dia 1 do mês", () => {
    expect(
      addWishToPlanningSchema.safeParse({ scope: "individual", wishId: WISH_ID, month: "2026-12-01" })
        .success,
    ).toBe(true);
  });

  it("recusa um wishId inválido", () => {
    expect(
      addWishToPlanningSchema.safeParse({ scope: "individual", wishId: "x", month: "2026-12-01" })
        .success,
    ).toBe(false);
  });

  it("recusa um mês fora do formato YYYY-MM-01", () => {
    expect(
      addWishToPlanningSchema.safeParse({ scope: "couple", wishId: WISH_ID, month: "2026-12-05" })
        .success,
    ).toBe(false);
  });
});
