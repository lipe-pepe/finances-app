import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const unsubscribeByToken = vi.fn();
vi.mock("@/features/closing-emails/preferences", () => ({
  unsubscribeByToken: (...args: unknown[]) => unsubscribeByToken(...args),
}));
const redirect = vi.fn((path: string) => {
  throw new Error(`REDIRECT:${path}`);
});
vi.mock("next/navigation", () => ({ redirect: (path: string) => redirect(path) }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import UnsubscribePage from "@/app/[lang]/unsubscribe/[token]/page";
import { serverI18nState } from "../../setup/i18n";

// Spec 026 (US3): página pública de descadastro, cenários 3.1 e 3.4 e FR-025

const TOKEN = "0b8f5f5e-6f8b-4d5e-9d6a-3b8f4b0a1c2d";
const props = { params: Promise.resolve({ lang: "pt-BR", token: TOKEN }) };

beforeEach(() => {
  unsubscribeByToken.mockReset();
  redirect.mockClear();
  serverI18nState.locale = undefined;
});

describe("UnsubscribePage", () => {
  it("token válido: confirma e leva às Configurações", async () => {
    unsubscribeByToken.mockResolvedValue({ ok: true, locale: null });
    render(await UnsubscribePage(props));
    expect(unsubscribeByToken).toHaveBeenCalledWith(TOKEN);
    expect(
      screen.getByRole("heading", { name: "Você não vai mais receber os emails de fechamento do mês" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para Configurações" })).toHaveAttribute(
      "href",
      "/pt-BR/settings/profile",
    );
  });

  it("token inválido: mensagem e o caminho para Configurações › Perfil", async () => {
    unsubscribeByToken.mockResolvedValue({ ok: false });
    render(await UnsubscribePage(props));
    expect(
      screen.getByRole("heading", { name: "Este link de descadastro não é válido" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Configurações › Perfil/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para Configurações" })).toBeInTheDocument();
  });

  it("em inglês, com os mesmos elementos", async () => {
    serverI18nState.locale = "en-US";
    unsubscribeByToken.mockResolvedValue({ ok: true, locale: null });
    render(await UnsubscribePage({ params: Promise.resolve({ lang: "en-US", token: TOKEN }) }));
    expect(
      screen.getByRole("heading", { name: "You will no longer receive the month closing emails" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Settings" })).toHaveAttribute(
      "href",
      "/en-US/settings/profile",
    );
  });

  it("idioma guardado diferente do endereço: leva ao mesmo link no idioma guardado", async () => {
    unsubscribeByToken.mockResolvedValue({ ok: true, locale: "en-US" });
    await expect(UnsubscribePage(props)).rejects.toThrow(`REDIRECT:/en-US/unsubscribe/${TOKEN}`);
  });

  it("a logo aparece no topo", async () => {
    unsubscribeByToken.mockResolvedValue({ ok: true, locale: null });
    const { container } = render(await UnsubscribePage(props));
    expect(container.querySelectorAll("img")).toHaveLength(2);
  });
});
