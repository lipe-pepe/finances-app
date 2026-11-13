import { describe, expect, it } from "vitest";
import { HOME_PATH, resolveAuthRedirect } from "@/lib/auth-redirect";

describe("resolveAuthRedirect", () => {
  it("usa a Home (endereço inicial) como destino inicial (feature 009, FR-001)", () => {
    expect(HOME_PATH).toBe("/");
  });

  it("mantém o usuário logado na Home", () => {
    expect(resolveAuthRedirect("/", true)).toBeNull();
  });

  it("leva usuário logado do login para a Home", () => {
    expect(resolveAuthRedirect("/login", true)).toBe("/");
  });

  it("leva usuário deslogado das páginas da área logada para o login", () => {
    expect(resolveAuthRedirect("/", false)).toBe("/login");
    expect(resolveAuthRedirect("/planning", false)).toBe("/login");
    expect(resolveAuthRedirect("/control", false)).toBe("/login");
  });

  it("não redireciona usuário logado no Planejamento ou no Controle", () => {
    expect(resolveAuthRedirect("/planning", true)).toBeNull();
    expect(resolveAuthRedirect("/control", true)).toBeNull();
  });

  it("não redireciona usuário deslogado na tela de login", () => {
    expect(resolveAuthRedirect("/login", false)).toBeNull();
  });

  it("protege qualquer outra rota da área logada", () => {
    expect(resolveAuthRedirect("/qualquer-rota", false)).toBe("/login");
  });

  it("protege a página de perfil (feature 005, FR-009)", () => {
    expect(resolveAuthRedirect("/profile", false)).toBe("/login");
    expect(resolveAuthRedirect("/profile", true)).toBeNull();
  });
});
