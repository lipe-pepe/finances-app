import { beforeEach, describe, expect, it, vi } from "vitest";
import { replaceSearchParam } from "@/lib/replace-search-param";

// Troca de um parâmetro do endereço (feature 024, research R3)

const address = () => window.location.pathname + window.location.search + window.location.hash;

describe("replaceSearchParam", () => {
  beforeEach(() => window.history.replaceState(null, "", "/pt-BR/planning?tab=future#wish"));

  it("muda só o parâmetro pedido e mantém caminho e hash", () => {
    replaceSearchParam("view", "individual");
    expect(address()).toBe("/pt-BR/planning?tab=future&view=individual#wish");
  });

  it("não repassa o estado interno do Next, que faria o roteador ignorar a mudança", () => {
    window.history.replaceState({ __NA: true }, "");
    const replaceState = vi.spyOn(window.history, "replaceState");
    replaceSearchParam("view", "couple");
    expect(replaceState).toHaveBeenLastCalledWith(null, "", expect.any(String));
    replaceState.mockRestore();
  });

  it("null remove o parâmetro", () => {
    replaceSearchParam("tab", null);
    expect(address()).toBe("/pt-BR/planning#wish");
  });
});
