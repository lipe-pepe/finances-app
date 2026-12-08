import { beforeEach, describe, expect, it } from "vitest";
import { replaceSearchParam } from "@/lib/replace-search-param";

// Troca de um parâmetro do endereço (feature 024, research R3)

const address = () => window.location.pathname + window.location.search + window.location.hash;

describe("replaceSearchParam", () => {
  beforeEach(() => window.history.replaceState({ keep: 1 }, "", "/pt-BR/planning?tab=future#wish"));

  it("muda só o parâmetro pedido e mantém caminho, hash e estado", () => {
    replaceSearchParam("view", "individual");
    expect(address()).toBe("/pt-BR/planning?tab=future&view=individual#wish");
    expect(window.history.state).toEqual({ keep: 1 });
  });

  it("null remove o parâmetro", () => {
    replaceSearchParam("tab", null);
    expect(address()).toBe("/pt-BR/planning#wish");
  });
});
