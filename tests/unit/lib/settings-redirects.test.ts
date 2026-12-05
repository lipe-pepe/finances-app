import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

// O endereço antigo da página de Perfil leva à seção Perfil das Configurações (feature 020, FR-003)
describe("redirects do next.config", () => {
  it("redireciona /:lang/profile para /:lang/settings/profile (308)", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects).toContainEqual({
      source: "/:lang/profile",
      destination: "/:lang/settings/profile",
      permanent: true,
    });
  });
});
