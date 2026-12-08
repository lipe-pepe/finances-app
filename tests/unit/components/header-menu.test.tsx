import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { HeaderMenu } from "@/features/planning/components/header-menu";
import { ViewProvider } from "@/features/view/components/view-provider";
import { setTestUrl } from "../../setup/search-params";

// Menu do celular (feature 024, FR-022 e FR-023)

let narrow = true;
const listeners = new Set<() => void>();
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    get matches() {
      return narrow;
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }),
});

async function openMenu() {
  render(
    <ViewProvider hasCouple color="blue">
      <HeaderMenu current="control" />
    </ViewProvider>,
  );
  const button = screen.getByRole("button", { name: "Abrir menu" });
  await userEvent.click(button);
  return { button, dialog: screen.getByRole("dialog", { name: "Menu" }) };
}

describe("HeaderMenu", () => {
  beforeEach(() => {
    narrow = true;
    setTestUrl("/pt-BR/control?view=individual");
  });

  it("abre com os links, o idioma e o tema", async () => {
    const { dialog } = await openMenu();
    const nav = within(dialog).getByRole("navigation", { name: "Navegação principal" });
    expect(within(nav).getAllByRole("link")).toHaveLength(3);
    expect(within(nav).getByRole("link", { name: "Controle" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Listas" })).toHaveAttribute("href", "/pt-BR/lists?view=individual");
    expect(within(dialog).getByText("Idioma")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /^Idioma:/ })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /^Ativar tema/ })).toBeInTheDocument();
  });

  it("fecha ao escolher um link", async () => {
    await openMenu();
    const link = screen.getByRole("link", { name: "Listas" });
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each(["botão de fechar", "Esc"])("fecha com %s e o foco volta ao botão", async (way) => {
    const { button } = await openMenu();
    if (way === "Esc") await userEvent.keyboard("{Escape}");
    else await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await vi.waitFor(() => expect(button).toHaveFocus());
  });

  it("fecha quando a tela alarga", async () => {
    await openMenu();
    narrow = false;
    act(() => listeners.forEach((listener) => listener()));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
