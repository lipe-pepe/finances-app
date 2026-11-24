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
  it("não tem mais os links Planejamento e Controle (feature 009, FR-002)", async () => {
    render(await AppHeader());
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Planejamento" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Controle" })).not.toBeInTheDocument();
  });

  it("o nome da plataforma leva à Home (FR-003)", async () => {
    render(await AppHeader());
    const home = screen.getByRole("link", { name: "finances" });
    expect(home).toHaveAttribute("href", "/pt-BR");
    expect(within(home).getByRole("heading", { name: "finances" })).toBeInTheDocument();
    expect(home).toHaveClass("min-h-11");
  });

  it("mostra a logo da marca no link da Home, sem o ícone de carteira (feature 017, FR-018)", async () => {
    const { container } = render(await AppHeader());
    const home = screen.getByRole("link", { name: "finances" });
    expect(home.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelector("svg.lucide-wallet")).toBeNull();
  });

  it("mostra o seletor de idioma antes do avatar (feature 008, FR-002)", async () => {
    render(await AppHeader());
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
      render(await AppHeader(), { wrapper: EnglishWrapper });
      expect(screen.getByRole("link", { name: "finances" })).toHaveAttribute("href", "/en-US");
      expect(screen.getByRole("button", { name: "Account menu for Ana Souza" })).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
    }
  });
});

function EnglishWrapper({ children }: { children: ReactNode }) {
  return <I18nTestWrapper locale="en-US">{children}</I18nTestWrapper>;
}
