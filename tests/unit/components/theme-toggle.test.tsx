import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/theme-toggle";
import { renderWithI18n } from "../../setup/i18n";

// Botão de tema claro/escuro do cabeçalho (feature 022, US3, FR-003 a FR-005)

const root = document.documentElement;

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduce : false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  root.setAttribute("data-theme", "light");
  mockReducedMotion(false);
});

afterEach(() => {
  localStorage.clear();
  root.removeAttribute("data-theme");
  root.classList.remove("theme-transition");
  // jsdom não tem View Transitions; os testes que a simulam a removem aqui
  delete (document as { startViewTransition?: unknown }).startViewTransition;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("ThemeToggle", () => {
  it("no tema claro, o nome diz que ativa o escuro, com alvo de 44 px", () => {
    renderWithI18n(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Ativar tema escuro" });
    expect(button).toHaveClass("size-11");
  });

  it("clicar troca o tema, salva no navegador e atualiza o nome", async () => {
    const user = userEvent.setup();
    renderWithI18n(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Ativar tema escuro" }));
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(await screen.findByRole("button", { name: "Ativar tema claro" })).toBeInTheDocument();
  });

  it("sem View Transitions, liga a transição de cores e a desliga depois de 300 ms", () => {
    vi.useFakeTimers();
    renderWithI18n(<ThemeToggle />);
    act(() => screen.getByRole("button", { name: "Ativar tema escuro" }).click());
    expect(root).toHaveClass("theme-transition");
    act(() => vi.advanceTimersByTime(300));
    expect(root).not.toHaveClass("theme-transition");
  });

  it("com View Transitions, troca o tema dentro da transição", async () => {
    const startViewTransition = vi.fn((update: () => void) => update());
    Object.assign(document, { startViewTransition });
    const user = userEvent.setup();
    renderWithI18n(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Ativar tema escuro" }));
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(root).toHaveAttribute("data-theme", "dark");
  });

  it("com movimento reduzido, troca direto, sem transição", async () => {
    mockReducedMotion(true);
    const startViewTransition = vi.fn();
    Object.assign(document, { startViewTransition });
    const user = userEvent.setup();
    renderWithI18n(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Ativar tema escuro" }));
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(root).not.toHaveClass("theme-transition");
    expect(root).toHaveAttribute("data-theme", "dark");
  });

  it("sem localStorage, troca o tema mesmo assim", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    const user = userEvent.setup();
    renderWithI18n(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Ativar tema escuro" }));
    expect(root).toHaveAttribute("data-theme", "dark");
  });
});
