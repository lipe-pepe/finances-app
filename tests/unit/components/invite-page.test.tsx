import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const previewPartnerInvite = vi.fn();
vi.mock("@/features/couple/invites", () => ({
  previewPartnerInvite: (...args: unknown[]) => previewPartnerInvite(...args),
}));
vi.mock("@/features/couple/actions", () => ({ acceptInvite: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/auth", () => ({ requireUserId: vi.fn(async () => "user-b") }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import InvitePage from "@/app/[lang]/invite/[token]/page";
import { serverI18nState } from "../../setup/i18n";

// Página do convite: confirmação ou recusa, sem formar casal ao abrir (feature 011, T040)

const TOKEN = "a".repeat(43);
const props = () => ({ params: Promise.resolve({ lang: "pt-BR", token: TOKEN }) });

describe("InvitePage", () => {
  afterEach(() => {
    previewPartnerInvite.mockReset();
    serverI18nState.locale = undefined;
  });

  it("convite válido mostra a confirmação com quem convidou", async () => {
    previewPartnerInvite.mockResolvedValue({ ok: true, inviter: { displayName: "Ana", initials: "A", color: "blue" },
      viewerColor: "green",
    });
    const { container } = render(await InvitePage(props()));
    expect(previewPartnerInvite).toHaveBeenCalledWith("user-b", TOKEN);
    expect(screen.getByRole("heading", { name: "finances" })).toBeInTheDocument();
    // Logo no lugar do ícone de carteira (feature 017, FR-019)
    expect(container.querySelectorAll("h1 img")).toHaveLength(2);
    expect(container.querySelector("svg.lucide-wallet")).toBeNull();
    expect(screen.getByRole("heading", { name: "Ana te convidou para formar um casal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aceitar" })).toBeInTheDocument();
  });

  it.each([
    ["invalid", "Este convite não vale mais. Peça um novo ao seu parceiro."],
    ["expired", "Este convite expirou. Peça um novo ao seu parceiro."],
    ["own", "Este é o seu próprio convite. Envie o link para o seu parceiro."],
    ["already-paired", "Você já faz parte de um casal."],
    ["inviter-paired", "Quem te convidou já faz parte de um casal."],
  ])("%s mostra só o aviso, sem botões nem quem convidou", async (error, message) => {
    previewPartnerInvite.mockResolvedValue({ ok: false, error });
    render(await InvitePage(props()));
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByTestId("user-avatar")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Home" })).toHaveAttribute("href", "/pt-BR");
  });

  it("recusa em inglês", async () => {
    serverI18nState.locale = "en-US";
    previewPartnerInvite.mockResolvedValue({ ok: false, error: "expired" });
    render(await InvitePage(props()));
    expect(screen.getByRole("alert")).toHaveTextContent("This invite has expired.");
    expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/en-US");
  });
});
