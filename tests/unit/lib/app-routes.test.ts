import { describe, expect, it } from "vitest";
import { localizePath } from "@/i18n/locale-routing";
import { HOME_PATH, PLANNING_PATH, withView } from "@/lib/app-routes";

// Endereços com a aba (feature 024, research R5)

describe("withView", () => {
  it("acrescenta a aba ao caminho", () => {
    expect(withView(HOME_PATH, "couple")).toBe("/?view=couple");
    expect(withView(PLANNING_PATH, "individual")).toBe("/planning?view=individual");
  });

  it("a Home localizada não ganha barra dupla", () => {
    expect(withView(localizePath("pt-BR", HOME_PATH), "couple")).toBe("/pt-BR?view=couple");
  });
});
