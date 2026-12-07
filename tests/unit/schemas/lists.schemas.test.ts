import { describe, expect, it } from "vitest";
import {
  addListItemToPlanningSchema,
  createListItemSchema,
  createListItemUpdateSchema,
  LIST_ITEM_URL_MAX_LENGTH,
  listItemUrlSchema,
} from "@/features/lists/schemas";

// Lista de desejos (feature 021): link (research R5), nome e valor (R6) e a ação de planejar

const WISH_ID = "11111111-1111-4111-8111-111111111111";

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues[0]?.message;
}

describe("listItemUrlSchema", () => {
  it.each(["", "   "])("vazio (%j) vira null", (value) => {
    expect(listItemUrlSchema.parse(value)).toBeNull();
  });

  it("mantém um link com https://", () => {
    expect(listItemUrlSchema.parse("https://a.com/x")).toBe("https://a.com/x");
  });

  it("aceita http em maiúsculas", () => {
    expect(listItemUrlSchema.safeParse("HTTP://a.com").success).toBe(true);
  });

  it("prefixa https:// quando não há protocolo", () => {
    expect(listItemUrlSchema.parse("loja.exemplo/camisa")).toBe("https://loja.exemplo/camisa");
  });

  it("trata host com porta como endereço sem protocolo", () => {
    expect(listItemUrlSchema.parse("loja.com:8080/x")).toBe("https://loja.com:8080/x");
  });

  it("remove os espaços nas pontas", () => {
    expect(listItemUrlSchema.parse("  https://a.com  ")).toBe("https://a.com");
  });

  it.each(["javascript:alert(1)", "mailto:a@b.com", "ftp://a.com", "data:text/html,x"])(
    "recusa o esquema de %s",
    (value) => {
      const result = listItemUrlSchema.safeParse(value);
      expect(result.success).toBe(false);
      expect(firstMessage(result)).toBe("lists.errors.urlInvalid");
    },
  );

  it("recusa um endereço sem ponto no host", () => {
    const result = listItemUrlSchema.safeParse("semponto");
    expect(result.success).toBe(false);
    expect(firstMessage(result)).toBe("lists.errors.urlInvalid");
  });

  it(`recusa mais de ${LIST_ITEM_URL_MAX_LENGTH} caracteres`, () => {
    const value = `https://a.com/${"x".repeat(LIST_ITEM_URL_MAX_LENGTH)}`;
    const result = listItemUrlSchema.safeParse(value);
    expect(result.success).toBe(false);
    expect(firstMessage(result)).toBe("lists.errors.urlTooLong");
  });
});

// Categoria válida dos casos abaixo (feature 022)
const CATEGORY_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

describe("createListItemSchema", () => {
  const pt = createListItemSchema("pt-BR", "wish");

  it("converte o valor no formato pt-BR para centavos", () => {
    const result = pt.parse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "  Camisa  ", amount: "120,00" });
    expect(result).toMatchObject({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: 12000 });
  });

  it("converte o valor no formato en-US", () => {
    const en = createListItemSchema("en-US", "wish");
    expect(en.parse({ kind: "wish", scope: "couple", categoryId: CATEGORY_ID, name: "Shirt", amount: "120.00" }).amount).toBe(12000);
  });

  it("exige o nome", () => {
    const result = pt.safeParse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "   ", amount: "10,00" });
    expect(firstMessage(result)).toBe("validation.nameRequired");
  });

  it("recusa nome com mais de 100 caracteres", () => {
    const result = pt.safeParse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "a".repeat(101), amount: "10,00" });
    expect(firstMessage(result)).toBe("validation.nameMaxLength");
  });

  it("recusa valor zero", () => {
    const result = pt.safeParse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "0" });
    expect(firstMessage(result)).toBe("validation.amountPositive");
  });

  it("só aceita os escopos individual e couple", () => {
    expect(pt.safeParse({ kind: "wish", scope: "other", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00" }).success).toBe(false);
  });

  it("exige a categoria (feature 022, FR-022)", () => {
    const missing = pt.safeParse({ kind: "wish", scope: "individual", name: "Camisa", amount: "1,00" });
    expect(firstMessage(missing)).toBe("validation.categoryRequired");
    const empty = pt.safeParse({ kind: "wish", scope: "individual", categoryId: "", name: "Camisa", amount: "1,00" });
    expect(firstMessage(empty)).toBe("validation.categoryRequired");
    expect(pt.parse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00" }).categoryId).toBe(
      CATEGORY_ID,
    );
  });

  it("a edição também exige a categoria", () => {
    const update = createListItemUpdateSchema("pt-BR", "wish");
    const result = update.safeParse({ kind: "wish", scope: "individual", id: CATEGORY_ID, name: "Camisa", amount: "1,00" });
    expect(firstMessage(result)).toBe("validation.categoryRequired");
  });

  it("normaliza o link e aceita a ausência dele", () => {
    expect(
      pt.parse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00", url: "loja.com" }).url,
    ).toBe("https://loja.com");
    expect(pt.parse({ kind: "wish", scope: "individual", categoryId: CATEGORY_ID, name: "Camisa", amount: "1,00" }).url).toBeUndefined();
  });
});

describe("createListItemSchema por tipo (feature 023)", () => {
  const base = { scope: "individual", name: "Apartamento", amount: "300.000,00" };

  it("meta: categoria opcional e nunca sai com link", () => {
    const goal = createListItemSchema("pt-BR", "goal");
    for (const categoryId of ["", "none", null, undefined]) {
      const parsed = goal.parse({ ...base, kind: "goal", categoryId, url: "loja.com" });
      expect(parsed.categoryId).toBeNull();
      expect(parsed.url).toBeNull();
    }
    expect(goal.parse({ ...base, kind: "goal", categoryId: CATEGORY_ID }).categoryId).toBe(CATEGORY_ID);
  });

  it("pendência: categoria obrigatória e link aceito", () => {
    const pending = createListItemSchema("pt-BR", "pending");
    expect(pending.safeParse({ ...base, kind: "pending", categoryId: "" }).success).toBe(false);
    expect(pending.parse({ ...base, kind: "pending", categoryId: CATEGORY_ID, url: "a.com" }).url).toBe("https://a.com");
  });

  it("recusa tipo inválido e a edição exige o id", () => {
    expect(createListItemSchema("pt-BR", "wish").safeParse({ ...base, kind: "x", categoryId: CATEGORY_ID }).success).toBe(false);
    expect(
      createListItemUpdateSchema("pt-BR", "goal").safeParse({ ...base, kind: "goal" }).success,
    ).toBe(false);
  });
});

describe("addListItemToPlanningSchema", () => {
  it("aceita um uuid e o dia 1 do mês", () => {
    expect(
      addListItemToPlanningSchema.safeParse({ scope: "individual", listItemId: WISH_ID, month: "2026-12-01" })
        .success,
    ).toBe(true);
  });

  it("recusa um listItemId inválido", () => {
    expect(
      addListItemToPlanningSchema.safeParse({ scope: "individual", listItemId: "x", month: "2026-12-01" })
        .success,
    ).toBe(false);
  });

  it("recusa um mês fora do formato YYYY-MM-01", () => {
    expect(
      addListItemToPlanningSchema.safeParse({ scope: "couple", listItemId: WISH_ID, month: "2026-12-05" })
        .success,
    ).toBe(false);
  });
});
