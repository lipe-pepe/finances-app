import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/planning/components/app-header", () => ({ AppHeader: () => <header>cabeçalho</header> }));
vi.mock("@/features/view/components/view-scope", () => ({
  ViewScope: ({ fixedView, children }: { fixedView: string; children: React.ReactNode }) => (
    <div data-testid="scope" data-view={fixedView}>
      {children}
    </div>
  ),
}));
vi.mock("@/components/back-link", () => ({
  BackLink: ({ href }: { href: string }) => <a href={href}>Voltar</a>,
}));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { SettingsShell } from "@/features/settings/components/settings-shell";

// Página de Configurações (feature 020, FR-004): título, menu lateral e seção ativa
describe("SettingsShell", () => {
  it("mostra o título e o menu com Perfil e Casal", async () => {
    render(await SettingsShell({ active: "profile", children: <p>conteúdo</p> }));
    expect(screen.getByRole("heading", { level: 1, name: "Configurações" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Seções das configurações" });
    expect(within(nav).getByRole("link", { name: "Perfil" })).toHaveAttribute("href", "/pt-BR/settings/profile");
    expect(within(nav).getByRole("link", { name: "Casal" })).toHaveAttribute("href", "/pt-BR/settings/couple");
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });

  it.each([
    ["profile", "Perfil", "Casal"],
    ["couple", "Casal", "Perfil"],
  ] as const)("com active=%s, só o link ativo tem aria-current", async (active, current, other) => {
    render(await SettingsShell({ active, children: null }));
    const nav = screen.getByRole("navigation", { name: "Seções das configurações" });
    const activeLink = within(nav).getByRole("link", { name: current });
    expect(activeLink).toHaveAttribute("aria-current", "page");
    // Destaque além da cor: negrito no item ativo
    expect(activeLink).toHaveClass("font-semibold");
    expect(within(nav).getByRole("link", { name: other })).not.toHaveAttribute("aria-current");
  });

  it.each([
    ["profile", "individual"],
    ["couple", "couple"],
  ] as const)("a seção %s tem o contexto %s (feature 024)", async (active, view) => {
    render(await SettingsShell({ active, children: null }));
    expect(screen.getByTestId("scope")).toHaveAttribute("data-view", view);
  });

  it("tem o link de voltar para a Home e alvos de 44 px", async () => {
    render(await SettingsShell({ active: "profile", children: null }));
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/pt-BR?view=individual");
    const nav = screen.getByRole("navigation", { name: "Seções das configurações" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link).toHaveClass("min-h-11");
    }
  });
});
