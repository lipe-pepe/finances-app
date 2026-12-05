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
  it("tem a navegação com Planejamento e Lista de Desejos, sem Controle (feature 021, FR-001)", async () => {
    render(await AppHeader({}));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(within(nav).getByRole("link", { name: "Planejamento" })).toHaveAttribute("href", "/pt-BR");
    expect(within(nav).getByRole("link", { name: "Lista de Desejos" })).toHaveAttribute(
      "href",
      "/pt-BR/wishlist",
    );
    expect(screen.queryByRole("link", { name: "Controle" })).not.toBeInTheDocument();
  });

  it("sem prop, Planejamento é o link atual, com indicador além da cor e sem a linha rosa (feature 022, FR-002)", async () => {
    render(await AppHeader({}));
    const planning = screen.getByRole("link", { name: "Planejamento" });
    const wishlist = screen.getByRole("link", { name: "Lista de Desejos" });
    expect(planning).toHaveAttribute("aria-current", "page");
    expect(planning).toHaveClass("font-semibold", "text-foreground");
    expect(planning.className).not.toMatch(/border-b-2|border-primary/);
    expect(wishlist).not.toHaveAttribute("aria-current");
    expect(wishlist).toHaveClass("font-normal", "text-muted-foreground");
  });

  it("os links da navegação não têm ícones (feature 022, FR-001)", async () => {
    render(await AppHeader({}));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(nav.querySelector("svg")).toBeNull();
  });

  it("com current='wishlist', só a Lista de Desejos é o link atual", async () => {
    render(await AppHeader({ current: "wishlist" }));
    expect(screen.getByRole("link", { name: "Lista de Desejos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Planejamento" })).not.toHaveAttribute("aria-current");
  });

  it("com current={null}, nenhum link é o atual", async () => {
    render(await AppHeader({ current: null }));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("os links da navegação têm alvo de 44 px", async () => {
    render(await AppHeader({}));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link).toHaveClass("min-h-11");
    }
  });

  it("o nome da plataforma leva à Home (FR-003)", async () => {
    render(await AppHeader({}));
    const home = screen.getByRole("link", { name: "Duplan" });
    expect(home).toHaveAttribute("href", "/pt-BR");
    expect(within(home).getByRole("heading", { name: "Duplan" })).toBeInTheDocument();
    expect(home).toHaveClass("min-h-11");
  });

  it("mostra a logo da marca no link da Home, sem o ícone de carteira (feature 017, FR-018)", async () => {
    const { container } = render(await AppHeader({}));
    const home = screen.getByRole("link", { name: "Duplan" });
    expect(home.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelector("svg.lucide-wallet")).toBeNull();
  });

  it("o botão de tema fica antes do seletor de idioma (feature 022, FR-003)", async () => {
    render(await AppHeader({}));
    const theme = screen.getByRole("button", { name: /^Ativar tema/ });
    const language = screen.getByRole("button", { name: "Idioma: Português (Brasil)" });
    expect(theme.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("mostra o seletor de idioma antes do avatar (feature 008, FR-002)", async () => {
    render(await AppHeader({}));
    const language = screen.getByRole("button", { name: "Idioma: Português (Brasil)" });
    const avatar = screen.getByRole("button", { name: "Menu da conta de Ana Souza" });
    expect(language.compareDocumentPosition(avatar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("AS")).toBeInTheDocument();
  });
});

describe("AppHeader em inglês (feature 008)", () => {
  it("leva à Home em /en-US e mantém o nome sem tradução", async () => {
    serverI18nState.locale = "en-US";
    try {
      render(await AppHeader({}), { wrapper: EnglishWrapper });
      expect(screen.getByRole("link", { name: "Duplan" })).toHaveAttribute("href", "/en-US");
      expect(screen.getByRole("button", { name: "Account menu for Ana Souza" })).toBeInTheDocument();
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Planning" })).toHaveAttribute("href", "/en-US");
      expect(screen.getByRole("link", { name: "Wishlist" })).toHaveAttribute("href", "/en-US/wishlist");
    } finally {
      serverI18nState.locale = undefined;
    }
  });
});

function EnglishWrapper({ children }: { children: ReactNode }) {
  return <I18nTestWrapper locale="en-US">{children}</I18nTestWrapper>;
}
