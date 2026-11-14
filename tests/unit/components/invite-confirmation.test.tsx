import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const acceptInvite = vi.fn();
vi.mock("@/features/couple/actions", () => ({ acceptInvite: (...args: unknown[]) => acceptInvite(...args) }));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

import { InviteConfirmation } from "@/features/couple/components/invite-confirmation";
import { renderWithI18n } from "../../setup/i18n";

// Tela de confirmação do convite (feature 011, FR-008, US2/AC1–2 e AC8, T040)

const TOKEN = "a".repeat(43);
const INVITER = { displayName: "Ana Lima", initials: "AL" };

function renderConfirmation(locale?: "en-US") {
  return renderWithI18n(<InviteConfirmation token={TOKEN} inviter={INVITER} />, locale ? { locale } : undefined);
}

describe("InviteConfirmation", () => {
  beforeEach(() => {
    acceptInvite.mockReset();
    push.mockReset();
  });

  it("mostra as iniciais e o nome de quem convidou, sem foto, com Aceitar e Agora não", () => {
    renderConfirmation();
    expect(screen.getByRole("heading", { name: "Ana Lima te convidou para formar um casal" })).toBeInTheDocument();
    const avatar = screen.getByTestId("user-avatar");
    expect(avatar).toHaveTextContent("AL");
    expect(avatar.querySelector("img")).toBeNull();
    expect(screen.getByRole("button", { name: "Aceitar" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "Agora não" })).toHaveAttribute("href", "/pt-BR");
    expect(acceptInvite).not.toHaveBeenCalled();
  });

  it("Aceitar chama a action com o token e o idioma e fica desabilitado durante o envio", async () => {
    acceptInvite.mockReturnValue(new Promise(() => {}));
    renderConfirmation();
    await userEvent.click(screen.getByRole("button", { name: "Aceitar" }));
    expect(acceptInvite).toHaveBeenCalledWith({ token: TOKEN, locale: "pt-BR" });
    expect(screen.getByRole("button", { name: "Aceitando…" })).toBeDisabled();
  });

  it("convite que deixou de valer troca a tela pelo aviso, sem botões nem nome (US2/AC8)", async () => {
    acceptInvite.mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { invite: ["couple.errors.invalid"] } },
    });
    renderConfirmation();
    await userEvent.click(screen.getByRole("button", { name: "Aceitar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este convite não vale mais. Peça um novo ao seu parceiro.",
    );
    expect(screen.queryByRole("button", { name: "Aceitar" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Ana Lima/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Home" })).toHaveAttribute("href", "/pt-BR");
  });

  it("erro inesperado mostra a mensagem genérica e mantém os botões", async () => {
    acceptInvite.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderConfirmation();
    await userEvent.click(screen.getByRole("button", { name: "Aceitar" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aceitar" })).toBeEnabled();
  });

  it("em inglês", () => {
    renderConfirmation("en-US");
    expect(screen.getByRole("heading", { name: "Ana Lima invited you to be a couple" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Not now" })).toHaveAttribute("href", "/en-US");
  });
});
