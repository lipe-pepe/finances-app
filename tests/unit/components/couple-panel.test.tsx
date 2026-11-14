import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/toast";
import { CouplePanel } from "@/features/couple/components/couple-panel";
import { renderWithI18n } from "../../setup/i18n";

// Aba Casal sem parceiro: aviso e convite (feature 011, US1)

const createPartnerInvite = vi.fn();
vi.mock("@/features/couple/actions", () => ({
  createPartnerInvite: () => createPartnerInvite(),
}));

const TOKEN = "a".repeat(43);

function renderPanel(locale: "pt-BR" | "en-US" = "pt-BR", props: Parameters<typeof CouplePanel>[0] = {}) {
  return renderWithI18n(
    <ToastProvider>
      <CouplePanel {...props} />
    </ToastProvider>,
    { locale },
  );
}

describe("CouplePanel sem casal", () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createPartnerInvite.mockResolvedValue({
      ok: true,
      data: { token: TOKEN, expiresAt: "2026-11-21T12:00:00.000Z" },
    });
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  afterEach(() => vi.clearAllMocks());

  it("mostra só o aviso e o botão de convite", () => {
    renderPanel();
    expect(screen.getByText("Você ainda não tem um parceiro")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Convidar parceiro" })).toBeEnabled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("gera o convite, copia o link localizado e mostra o toast", async () => {
    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Convidar parceiro" }));
    expect(createPartnerInvite).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(`http://localhost:3000/pt-BR/invite/${TOKEN}`);
    expect(await screen.findByRole("status")).toHaveTextContent("Link copiado. Envie para o seu parceiro.");
  });

  it("desabilita o botão enquanto gera o convite", async () => {
    let resolve: (value: unknown) => void = () => {};
    createPartnerInvite.mockReturnValue(new Promise((done) => (resolve = done)));
    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Convidar parceiro" }));
    expect(screen.getByRole("button", { name: "Gerando convite…" })).toBeDisabled();
    resolve({ ok: true, data: { token: TOKEN, expiresAt: "2026-11-21T12:00:00.000Z" } });
    expect(await screen.findByRole("button", { name: "Convidar parceiro" })).toBeEnabled();
  });

  it("sem acesso à área de transferência, mostra o link para copiar à mão", async () => {
    writeText.mockRejectedValue(new Error("negado"));
    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Convidar parceiro" }));
    const field = await screen.findByRole("textbox", { name: "Link de convite" });
    expect(field).toHaveValue(`http://localhost:3000/pt-BR/invite/${TOKEN}`);
    expect(field).toHaveAttribute("readonly");
    expect(screen.getByText("Copie o link e envie para o seu parceiro.")).toBeInTheDocument();
    expect(screen.queryByText("Link copiado. Envie para o seu parceiro.")).not.toBeInTheDocument();
  });

  it("erro da action mostra a mensagem traduzida", async () => {
    createPartnerInvite.mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { invite: ["couple.errors.alreadyPaired"] } },
    });
    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Convidar parceiro" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Você já faz parte de um casal.");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("em inglês", async () => {
    renderPanel("en-US");
    expect(screen.getByText("You don't have a partner yet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Invite partner" }));
    expect(writeText).toHaveBeenCalledWith(`http://localhost:3000/en-US/invite/${TOKEN}`);
  });
});

describe("CouplePanel com recusa do convite (US2)", () => {
  it.each([
    ["invalid", "Este convite não vale mais. Peça um novo ao seu parceiro."],
    ["expired", "Este convite expirou. Peça um novo ao seu parceiro."],
    ["own", "Este é o seu próprio convite. Envie o link para o seu parceiro."],
    ["already-paired", "Você já faz parte de um casal."],
    ["inviter-paired", "Quem te convidou já faz parte de um casal."],
  ] as const)("%s mostra a mensagem acima do conteúdo", (code, message) => {
    renderPanel("pt-BR", { inviteError: code });
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.getByText("Você ainda não tem um parceiro")).toBeInTheDocument();
  });

  it("tira o código do endereço para a mensagem não se repetir", () => {
    window.history.replaceState(null, "", "/pt-BR?view=couple&invite=expired");
    renderPanel("pt-BR", { inviteError: "expired" });
    expect(window.location.search).toBe("?view=couple");
  });

  it("em inglês", () => {
    renderPanel("en-US", { inviteError: "own" });
    expect(screen.getByRole("alert")).toHaveTextContent("This is your own invite.");
  });
});

describe("CouplePanel com casal (US3)", () => {
  const couple = {
    me: { displayName: "Ana", initials: "A", avatarUrl: null },
    partner: { displayName: "Bruno", initials: "B", avatarUrl: null },
  };

  it("mostra só o casal: sem aviso nem botão de convite", () => {
    renderPanel("pt-BR", { couple });
    expect(screen.getByText("Ana e Bruno")).toBeInTheDocument();
    expect(screen.queryByText("Você ainda não tem um parceiro")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Convidar parceiro" })).not.toBeInTheDocument();
  });
});
