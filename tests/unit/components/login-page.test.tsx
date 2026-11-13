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

// Tela de login com o novo nome e ícone da plataforma (feature 008, FR-023/FR-024)
describe("LoginPage", () => {
  it("mostra 'finances' com o ícone de carteira rosa", async () => {
    const { container } = render(await LoginPage());
    expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
    const logo = container.querySelector('[aria-hidden="true"].bg-primary');
    expect(logo?.querySelector("svg.lucide-wallet")).not.toBeNull();
  });

  it("mostra os textos no idioma do endereço, com o mesmo nome da plataforma", async () => {
    serverI18nState.locale = "en-US";
    try {
      render(await LoginPage());
      expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
      expect(
        screen.getByText("Sign in with your email and password to access your planning."),
      ).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
    }
  });
});
