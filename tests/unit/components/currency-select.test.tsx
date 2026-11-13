import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateCurrency = vi.fn();
vi.mock("@/features/profile/actions", () => ({
  updateCurrency: (...args: unknown[]) => updateCurrency(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { CurrencySelect } from "@/features/profile/components/currency-select";
import { renderWithI18n } from "../../setup/i18n";

const WARNING =
  "Os valores já registrados não serão convertidos: os números continuam os mesmos e passam a ser exibidos em Dólar americano.";

async function choose(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("combobox", { name: "Moeda" }));
  await user.click(await screen.findByRole("option", { name }));
}

describe("CurrencySelect (feature 008, US2)", () => {
  beforeEach(() => {
    updateCurrency.mockReset();
  });

  it("mostra a moeda atual no idioma, sem modo de edição (FR-014/015)", () => {
    const { unmount } = renderWithI18n(<CurrencySelect currency="BRL" />);
    expect(screen.getByRole("combobox", { name: "Moeda" })).toHaveTextContent(
      "Real brasileiro (R$)",
    );
    unmount();
    renderWithI18n(<CurrencySelect currency="BRL" />, { locale: "en-US" });
    expect(screen.getByRole("combobox", { name: "Currency" })).toHaveTextContent(
      "Brazilian real (R$)",
    );
  });

  it("lista as cinco moedas na ordem, com nome e símbolo (FR-013)", async () => {
    const user = userEvent.setup();
    renderWithI18n(<CurrencySelect currency="BRL" />);
    await user.click(screen.getByRole("combobox", { name: "Moeda" }));
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Real brasileiro (R$)",
      "Dólar americano (US$)",
      "Dólar canadense (CA$)",
      "Libra esterlina (£)",
      "Euro (€)",
    ]);
  });

  it("escolher a mesma moeda não abre aviso nem salva", async () => {
    const user = userEvent.setup();
    renderWithI18n(<CurrencySelect currency="BRL" />);
    await choose(user, "Real brasileiro (R$)");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(updateCurrency).not.toHaveBeenCalled();
  });

  it("escolher outra moeda abre o aviso de não conversão na hora (FR-016)", async () => {
    const user = userEvent.setup();
    renderWithI18n(<CurrencySelect currency="BRL" />);
    await choose(user, "Dólar americano (US$)");
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Trocar a moeda para Dólar americano?");
    expect(dialog).toHaveTextContent(WARNING);
    expect(updateCurrency).not.toHaveBeenCalled();
  });

  it.each([
    ["botão", async (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole("button", { name: "Cancelar" }))],
    ["Esc", async (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}")],
  ])("cancelar pelo %s mantém a moeda anterior (FR-017)", async (_, cancel) => {
    const user = userEvent.setup();
    renderWithI18n(<CurrencySelect currency="BRL" />);
    await choose(user, "Dólar americano (US$)");
    await screen.findByRole("alertdialog");
    await cancel(user);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(screen.getByRole("combobox", { name: "Moeda" })).toHaveTextContent(
      "Real brasileiro (R$)",
    );
    expect(updateCurrency).not.toHaveBeenCalled();
  });

  it("confirmar salva automaticamente e mostra a confirmação (FR-017)", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    updateCurrency.mockReturnValue(new Promise((r) => (resolve = r)));
    const user = userEvent.setup();
    renderWithI18n(<CurrencySelect currency="BRL" />);
    await choose(user, "Dólar americano (US$)");
    await user.click(await screen.findByRole("button", { name: "Trocar moeda" }));
    expect(updateCurrency).toHaveBeenCalledTimes(1);
    expect(updateCurrency).toHaveBeenCalledWith("USD");
    expect(screen.getByRole("combobox", { name: "Moeda" })).toBeDisabled();
    resolve({ ok: true, data: { currency: "USD" } });
    expect(await screen.findByRole("status")).toHaveTextContent("Moeda atualizada.");
    expect(screen.getByRole("combobox", { name: "Moeda" })).toHaveTextContent(
      "Dólar americano (US$)",
    );
  });

  it.each([
    ["erro do servidor", () => updateCurrency.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } }),
      "Não foi possível concluir a operação. Tente novamente."],
    ["falha de conexão", () => updateCurrency.mockRejectedValue(new TypeError("Failed to fetch")),
      "Não foi possível salvar. Verifique sua conexão e tente novamente."],
  ])("com %s volta para a moeda anterior e avisa", async (_, setup, message) => {
    setup();
    const user = userEvent.setup();
    renderWithI18n(<CurrencySelect currency="BRL" />);
    await choose(user, "Euro (€)");
    await user.click(await screen.findByRole("button", { name: "Trocar moeda" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("combobox", { name: "Moeda" })).toHaveTextContent(
      "Real brasileiro (R$)",
    );
  });

  it("acompanha a moeda do servidor depois de salvar (revalidação)", () => {
    const { rerender } = renderWithI18n(<CurrencySelect currency="BRL" />);
    rerender(<CurrencySelect currency="GBP" />);
    expect(screen.getByRole("combobox", { name: "Moeda" })).toHaveTextContent("Libra esterlina (£)");
  });
});
