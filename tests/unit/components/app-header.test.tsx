import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({ signOut: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/pt-BR/control",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth", () => ({ requireUserId: vi.fn(async () => "user-1") }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());
vi.mock("@/features/profile/queries", () => ({
  getProfile: vi.fn(async () => ({
    firstName: "Ana",
    lastName: "Souza",
    email: "ana@teste.local",
    avatarUrl: null,
    initials: "AS",
    displayName: "Ana Souza",
    currency: "BRL",
  })),
}));

import { AppHeader } from "@/features/planning/components/app-header";
import type { ReactNode } from "react";
import { I18nTestWrapper, serverI18nState } from "../../setup/i18n";

describe("AppHeader", () => {
  it("mostra os botões das duas partes com o Controle como página atual", async () => {
    render(await AppHeader({ current: "control" }));
    const nav = screen.getByRole("navigation", { name: "Seções" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Planejamento", "Controle"]);

    const planning = within(nav).getByRole("link", { name: "Planejamento" });
    const control = within(nav).getByRole("link", { name: "Controle" });
    expect(planning).toHaveAttribute("href", "/pt-BR/planning");
    expect(control).toHaveAttribute("href", "/pt-BR/control");
    expect(control).toHaveAttribute("aria-current", "page");
    expect(planning).not.toHaveAttribute("aria-current");
  });

  it("destaca o Planejamento quando ele é a página atual", async () => {
    render(await AppHeader({ current: "planning" }));
    expect(screen.getByRole("link", { name: "Planejamento" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Controle" })).not.toHaveAttribute("aria-current");
  });

  it("mantém o título e troca o botão Sair pelo avatar da conta (FR-001/006)", async () => {
    render(await AppHeader({ current: "control" }));
    expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sair" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu da conta de Ana Souza" })).toBeInTheDocument();
    expect(screen.getByText("AS")).toBeInTheDocument();
  });

  it("mostra o seletor de idioma antes do avatar (feature 008, FR-002)", async () => {
    render(await AppHeader({ current: "control" }));
    const language = screen.getByRole("button", { name: "Idioma: Português (Brasil)" });
    const avatar = screen.getByRole("button", { name: "Menu da conta de Ana Souza" });
    expect(language.compareDocumentPosition(avatar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("não destaca nenhuma seção quando não há página atual (perfil)", async () => {
    render(await AppHeader({}));
    const nav = screen.getByRole("navigation", { name: "Seções" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("mostra o logo da marca e sublinha a página atual", async () => {
    const { container } = render(await AppHeader({ current: "control" }));
    const logo = container.querySelector('[aria-hidden="true"].bg-primary');
    expect(logo).not.toBeNull();
    // Ícone de carteira (Wallet) no lugar do gráfico de pizza (feature 008, FR-024)
    expect(logo?.querySelector("svg.lucide-wallet")).not.toBeNull();
    expect(container.querySelector("svg.lucide-chart-pie, svg.lucide-pie-chart")).toBeNull();
    expect(screen.getByRole("link", { name: "Controle" })).toHaveClass("border-primary");
    expect(screen.getByRole("link", { name: "Planejamento" })).toHaveClass("border-transparent");
  });
});

describe("AppHeader em inglês (feature 008)", () => {
  it("traduz a navegação e o menu e usa links em /en-US", async () => {
    serverI18nState.locale = "en-US";
    try {
      render(await AppHeader({ current: "planning" }), { wrapper: EnglishWrapper });
      const nav = screen.getByRole("navigation", { name: "Sections" });
      expect(within(nav).getByRole("link", { name: "Planning" })).toHaveAttribute(
        "href",
        "/en-US/planning",
      );
      expect(within(nav).getByRole("link", { name: "Control" })).toHaveAttribute(
        "href",
        "/en-US/control",
      );
      expect(screen.getByRole("button", { name: "Account menu for Ana Souza" })).toBeInTheDocument();
      // O nome da plataforma não é traduzido (FR-005)
      expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
    }
  });
});

function EnglishWrapper({ children }: { children: ReactNode }) {
  return <I18nTestWrapper locale="en-US">{children}</I18nTestWrapper>;
}
