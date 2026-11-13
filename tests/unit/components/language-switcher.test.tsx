import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const navigation = { pathname: "/pt-BR/planning", search: "tab=present&part=education" };
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

import { LanguageSwitcher } from "@/i18n/components/language-switcher";
import { renderWithI18n } from "../../setup/i18n";

describe("LanguageSwitcher (feature 008, US1)", () => {
  beforeEach(() => {
    push.mockReset();
    navigation.pathname = "/pt-BR/planning";
    navigation.search = "tab=present&part=education";
  });

  it("indica o idioma atual no nome acessível, nos dois idiomas", () => {
    const { unmount } = renderWithI18n(<LanguageSwitcher />);
    expect(screen.getByRole("button", { name: "Idioma: Português (Brasil)" })).toHaveTextContent(
      "PT",
    );
    unmount();
    navigation.pathname = "/en-US/planning";
    renderWithI18n(<LanguageSwitcher />, { locale: "en-US" });
    expect(screen.getByRole("button", { name: "Language: English (US)" })).toHaveTextContent("EN");
  });

  it("lista os dois idiomas no próprio idioma e marca o atual", async () => {
    const user = userEvent.setup();
    renderWithI18n(<LanguageSwitcher />);
    await user.click(screen.getByRole("button", { name: "Idioma: Português (Brasil)" }));
    const options = await screen.findAllByRole("menuitemradio");
    expect(options.map((option) => option.textContent)).toEqual([
      "Português (Brasil)",
      "English (US)",
    ]);
    expect(options[0]).toHaveAttribute("lang", "pt-BR");
    expect(options[1]).toHaveAttribute("lang", "en-US");
    expect(options[0]).toHaveAttribute("aria-checked", "true");
    expect(options[1]).toHaveAttribute("aria-checked", "false");
  });

  it("troca o idioma mantendo caminho, aba e parte (FR-003)", async () => {
    const user = userEvent.setup();
    renderWithI18n(<LanguageSwitcher />);
    await user.click(screen.getByRole("button", { name: "Idioma: Português (Brasil)" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "English (US)" }));
    expect(push).toHaveBeenCalledWith("/en-US/planning?tab=present&part=education");
  });

  it("escolher o idioma atual não navega", async () => {
    const user = userEvent.setup();
    renderWithI18n(<LanguageSwitcher />);
    await user.click(screen.getByRole("button", { name: "Idioma: Português (Brasil)" }));
    await user.click(await screen.findByRole("menuitemradio", { name: "Português (Brasil)" }));
    expect(push).not.toHaveBeenCalled();
  });

  it("funciona pelo teclado e devolve o foco ao botão ao fechar", async () => {
    const user = userEvent.setup();
    renderWithI18n(<LanguageSwitcher />);
    const trigger = screen.getByRole("button", { name: "Idioma: Português (Brasil)" });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it("tem alvo de toque de 44 px", () => {
    renderWithI18n(<LanguageSwitcher />);
    expect(screen.getByRole("button", { name: "Idioma: Português (Brasil)" })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
  });
});
