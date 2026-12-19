import { describe, expect, it } from "vitest";
import {
  HOME_PATH,
  isEmailLinkPath,
  isLoginNextPath,
  resolveAuthRedirect,
} from "@/lib/auth-redirect";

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

  // Feature 026: botões dos emails de fechamento e descadastro público
  it("a página de descadastro é pública, com ou sem sessão", () => {
    const path = "/unsubscribe/0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d";
    expect(resolveAuthRedirect(path, false)).toBeNull();
    expect(resolveAuthRedirect(path, true)).toBeNull();
  });

  it("sem sessão num botão de email com query, volta ao destino depois do login", () => {
    expect(resolveAuthRedirect("/", false, "?view=couple&month=2026-11")).toBe(
      "/login?next=%2F%3Fview%3Dcouple%26month%3D2026-11",
    );
    expect(resolveAuthRedirect("/planning", false, "?view=individual&tab=income")).toBe(
      "/login?next=%2Fplanning%3Fview%3Dindividual%26tab%3Dincome",
    );
  });

  it("outros caminhos com query seguem para o login simples", () => {
    expect(resolveAuthRedirect("/control", false, "?view=couple")).toBe("/login");
    expect(resolveAuthRedirect("/", false, "")).toBe("/login");
  });
});

describe("isEmailLinkPath / isLoginNextPath", () => {
  it.each(["/", "/?view=couple&month=2026-11", "/planning", "/planning?view=couple&tab=income"])(
    "aceita %s",
    (value) => {
      expect(isEmailLinkPath(value)).toBe(true);
      expect(isLoginNextPath(value)).toBe(true);
    },
  );

  it.each([
    "https://outro.site",
    "//outro.site",
    "/settings",
    "/control?view=couple",
    "/?next=https://x.com",
    "/?a=1?b=2",
    "/planning/../login",
    undefined,
    42,
  ])("recusa %s", (value) => {
    expect(isEmailLinkPath(value)).toBe(false);
    expect(isLoginNextPath(value)).toBe(false);
  });

  it("o convite continua aceito no next do login", () => {
    expect(isLoginNextPath(`/invite/${"A".repeat(43)}`)).toBe(true);
  });
});
