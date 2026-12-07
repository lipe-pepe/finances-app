import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("next.config", () => {
  it("leva o endereço antigo da Lista de Desejos à página Listas (feature 023, FR-002)", async () => {
    expect(await nextConfig.redirects?.()).toContainEqual({
      source: "/:lang/wishlist",
      destination: "/:lang/lists",
      permanent: true,
    });
  });
});
