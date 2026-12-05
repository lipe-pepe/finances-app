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

  it("protege as Configurações, onde fica o perfil (feature 005, FR-009; feature 020)", () => {
    expect(resolveAuthRedirect("/settings/profile", false)).toBe("/login");
    expect(resolveAuthRedirect("/settings/profile", true)).toBeNull();
    expect(resolveAuthRedirect("/settings/couple", false)).toBe("/login");
  });

  it("sem sessão num link de convite, leva ao login com o convite como destino (feature 011)", () => {
    const token = "A".repeat(43);
    expect(resolveAuthRedirect(`/invite/${token}`, false)).toBe(`/login?next=%2Finvite%2F${token}`);
    expect(resolveAuthRedirect(`/invite/${token}`, true)).toBeNull();
  });

  it("não acrescenta next fora dos links de convite", () => {
    expect(resolveAuthRedirect("/invite/curto", false)).toBe("/login");
    expect(resolveAuthRedirect("/planning", false)).toBe("/login");
  });
});
