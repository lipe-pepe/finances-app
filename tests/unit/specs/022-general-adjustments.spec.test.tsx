import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({ signOut: vi.fn() }));
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());
vi.mock("@/lib/auth", () => ({ requireUserId: vi.fn(async () => "user-1") }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());
vi.mock("@/features/profile/queries", () => ({
  getProfile: vi.fn(async () => ({
    firstName: "Ana",
    lastName: "Souza",
    email: "ana@teste.local",
    avatarUrl: null,
    initials: "AS",
    displayName: "Ana Souza",
    currency: "BRL",
  })),
}));

import { AppHeader } from "@/features/planning/components/app-header";
import { ViewProvider } from "@/features/view/components/view-provider";
import { createListItemSchema } from "@/features/lists/schemas";
import { getCategoryStyle } from "@/lib/category-style";
import { formatDateInput, parseDateInput } from "@/lib/date-input";
import { THEME_INIT_SCRIPT, resolveTheme } from "@/lib/theme";
import { renderWithI18n } from "../../setup/i18n";

// Teste rastreável da spec 022 — Ajustes gerais (Princípio II da constituição)

const css = readFileSync(resolve(__dirname, "../../../src/app/globals.css"), "utf8");
const darkStart = css.indexOf('\n:root[data-theme="dark"] {');

// O cabeçalho lê a aba atual (feature 024)
async function header(current: "planning" | "lists") {
  return (
    <ViewProvider color="blue">
      {await AppHeader({ current })}
    </ViewProvider>
  );
}

describe("Spec 022 — Ajustes gerais", () => {
  it("FR-001 e FR-002: os links do cabeçalho não têm ícone nem linha rosa; o atual fica em negrito", async () => {
    renderWithI18n(await header("planning"));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(nav.querySelector("svg")).toBeNull();
    const planning = within(nav).getByRole("link", { name: "Planejamento" });
    expect(planning).toHaveAttribute("aria-current", "page");
    expect(planning).toHaveClass("font-semibold");
    expect(planning.className).not.toMatch(/border-b-2|border-primary/);
  });

  it("FR-003 e FR-005: o botão de tema está no cabeçalho e o script aplica a escolha salva antes da pintura", async () => {
    renderWithI18n(await header("planning"));
    expect(screen.getByRole("button", { name: /^Ativar tema/ })).toBeInTheDocument();
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(THEME_INIT_SCRIPT).toContain('localStorage.getItem("theme")');
    expect(css).toContain("@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *))");
  });

  it("FR-008 e FR-009: a data segue o idioma do app e datas inexistentes são recusadas", () => {
    expect(formatDateInput("2026-12-05", "pt-BR")).toBe("05/12/2026");
    expect(formatDateInput("2026-12-05", "en-US")).toBe("12/05/2026");
    expect(parseDateInput("03/12/2026", "pt-BR")).toBe("2026-12-03");
    expect(parseDateInput("31/02/2026", "pt-BR")).toBeNull();
  });

  it("FR-022: o desejo exige categoria", () => {
    const schema = createListItemSchema("pt-BR", "wish");
    expect(schema.safeParse({ kind: "wish", scope: "individual", name: "Camisa", amount: "1,00" }).success).toBe(false);
    expect(
      schema.safeParse({
        kind: "wish",
        scope: "individual",
        name: "Camisa",
        amount: "1,00",
        categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      }).success,
    ).toBe(true);
  });

  it("FR-029: a categoria Vestuário tem estilo próprio e tokens nos dois temas", () => {
    expect(getCategoryStyle("Vestuário").key).toBe("clothing");
    expect(css.slice(0, darkStart)).toMatch(/--category-clothing:\s*#[0-9a-f]{6}/i);
    expect(css.slice(darkStart)).toMatch(/--category-clothing:\s*#[0-9a-f]{6}/i);
  });
});
