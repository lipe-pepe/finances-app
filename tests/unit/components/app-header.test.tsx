import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({ signOut: vi.fn() }));
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());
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

import { AppHeader, type AppHeaderSection } from "@/features/planning/components/app-header";
import { ViewProvider, type ViewProviderProps } from "@/features/view/components/view-provider";
import type { ReactNode } from "react";
import { I18nTestWrapper, serverI18nState } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

async function header(
  current: AppHeaderSection | null = "planning",
  provider: Partial<ViewProviderProps> = {},
) {
  return (
    <ViewProvider hasCouple color="blue" {...provider}>
      {await AppHeader({ current })}
    </ViewProvider>
  );
}

describe("AppHeader", () => {
  beforeEach(() => setTestUrl("/pt-BR"));

  it("tem Planejamento, Controle e Listas, nessa ordem e com a aba atual (feature 024, FR-020 e FR-021)", async () => {
    render(await header());
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(within(nav).getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Planejamento", "/pt-BR/planning?view=couple"],
      ["Controle", "/pt-BR/control?view=couple"],
      ["Listas", "/pt-BR/lists?view=couple"],
    ]);
  });

  it("links e logo acompanham a troca de aba", async () => {
    render(await header());
    act(() => setTestUrl("/pt-BR?view=individual"));
    expect(screen.getByRole("link", { name: "Controle" })).toHaveAttribute("href", "/pt-BR/control?view=individual");
    expect(screen.getByRole("link", { name: "Duplan" })).toHaveAttribute("href", "/pt-BR?view=individual");
  });

  it("com fixedView, os links seguem o contexto da seção (FR-028)", async () => {
    setTestUrl("/pt-BR/settings/couple?view=individual");
    render(await header(null, { fixedView: "couple" }));
    expect(screen.getByRole("link", { name: "Listas" })).toHaveAttribute("href", "/pt-BR/lists?view=couple");
  });

  it("com current='control', só Controle é o link atual", async () => {
    render(await header("control"));
    expect(screen.getByRole("link", { name: "Controle" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Planejamento" })).not.toHaveAttribute("aria-current");
  });

  it("com current='planning', Planejamento é o link atual, com indicador além da cor e sem a linha rosa (feature 022, FR-002)", async () => {
    render(await header());
    const planning = screen.getByRole("link", { name: "Planejamento" });
    const wishlist = screen.getByRole("link", { name: "Listas" });
    expect(planning).toHaveAttribute("aria-current", "page");
    expect(planning).toHaveClass("font-semibold", "text-foreground");
    expect(planning.className).not.toMatch(/border-b-2|border-primary/);
    expect(wishlist).not.toHaveAttribute("aria-current");
    expect(wishlist).toHaveClass("font-normal", "text-muted-foreground");
  });

  it("os links da navegação não têm ícones (feature 022, FR-001)", async () => {
    render(await header());
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(nav.querySelector("svg")).toBeNull();
  });

  it("com current='lists', só Listas é o link atual", async () => {
    render(await header("lists"));
    expect(screen.getByRole("link", { name: "Listas" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Planejamento" })).not.toHaveAttribute("aria-current");
  });

  it("com current={null}, nenhum link é o atual", async () => {
    render(await header(null));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("os links da navegação têm alvo de 44 px", async () => {
    render(await header());
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    for (const link of within(nav).getAllByRole("link")) {
      expect(link).toHaveClass("min-h-11");
    }
  });

  it("o nome da plataforma leva à Home (FR-003)", async () => {
    render(await header());
    const home = screen.getByRole("link", { name: "Duplan" });
    expect(home).toHaveAttribute("href", "/pt-BR?view=couple");
    expect(within(home).getByRole("heading", { name: "Duplan" })).toBeInTheDocument();
    expect(home).toHaveClass("min-h-11");
  });

  it("mostra a logo da marca no link da Home, sem o ícone de carteira (feature 017, FR-018)", async () => {
    const { container } = render(await header());
    const home = screen.getByRole("link", { name: "Duplan" });
    expect(home.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelector("svg.lucide-wallet")).toBeNull();
  });

  it("o botão de tema fica antes do seletor de idioma (feature 022, FR-003)", async () => {
    render(await header());
    const theme = screen.getByRole("button", { name: /^Ativar tema/ });
    const language = screen.getByRole("button", { name: "Idioma: Português (Brasil)" });
    expect(theme.compareDocumentPosition(language) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("mostra o seletor de idioma antes do avatar (feature 008, FR-002)", async () => {
    render(await header());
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
      render(await header(), { wrapper: EnglishWrapper });
      expect(screen.getByRole("link", { name: "Duplan" })).toHaveAttribute("href", "/en-US?view=couple");
      expect(screen.getByRole("button", { name: "Account menu for Ana Souza" })).toBeInTheDocument();
      expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Planning" })).toHaveAttribute("href", "/en-US/planning?view=couple");
      expect(screen.getByRole("link", { name: "Lists" })).toHaveAttribute("href", "/en-US/lists?view=couple");
    } finally {
      serverI18nState.locale = undefined;
    }
  });
});

function EnglishWrapper({ children }: { children: ReactNode }) {
  return <I18nTestWrapper locale="en-US">{children}</I18nTestWrapper>;
}
