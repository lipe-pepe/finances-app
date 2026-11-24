import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({ signIn: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/auth", () => ({ getCurrentUserId: vi.fn(async () => null) }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import LoginPage from "@/app/[lang]/login/page";
import { serverI18nState } from "../../setup/i18n";

function pageProps(search: Record<string, string> = {}) {
  return { searchParams: Promise.resolve(search) };
}

const INVITE_NEXT = `/invite/${"a".repeat(43)}`;
const INVITE_NOTICE =
  "Você foi convidado para formar um casal. Entre com a sua conta para aceitar. Se ainda não tem conta, peça ao administrador.";

// Tela de login com o nome da plataforma (feature 008, FR-023/FR-024) e a logo (feature 017)
describe("LoginPage", () => {
  it("mostra a logo 'finances', sem o ícone de carteira (feature 017, FR-019)", async () => {
    const { container } = render(await LoginPage(pageProps()));
    expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
    expect(container.querySelectorAll("h1 img")).toHaveLength(2);
    expect(container.querySelector("svg.lucide-wallet")).toBeNull();
  });

  it("mostra os textos no idioma do endereço, com o mesmo nome da plataforma", async () => {
    serverI18nState.locale = "en-US";
    try {
      render(await LoginPage(pageProps()));
      expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
      expect(
        screen.getByText("Sign in with your email and password to access your planning."),
      ).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
    }
  });

  it("com next de convite, mostra o aviso de convite (feature 011)", async () => {
    render(await LoginPage(pageProps({ next: INVITE_NEXT })));
    expect(screen.getByText(INVITE_NOTICE)).toBeInTheDocument();
  });

  it("sem next, ou com next fora da regra, não mostra o aviso", async () => {
    const { unmount } = render(await LoginPage(pageProps()));
    expect(screen.queryByText(INVITE_NOTICE)).not.toBeInTheDocument();
    unmount();
    render(await LoginPage(pageProps({ next: "https://x.com" })));
    expect(screen.queryByText(INVITE_NOTICE)).not.toBeInTheDocument();
  });
});
