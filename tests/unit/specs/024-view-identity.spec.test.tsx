import { act, render, screen } from "@testing-library/react";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { HeaderNav } from "@/features/planning/components/header-nav";
import { ViewProvider } from "@/features/view/components/view-provider";
import { ViewTitle } from "@/features/view/components/view-title";
import { getCategoryStyle } from "@/lib/category-style";
import { resolveServer } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

// Teste unitário rastreável à spec specs/024-view-identity/spec.md (Princípio II).

const SRC = resolve(__dirname, "../../../src");
const css = readFileSync(resolve(SRC, "app/globals.css"), "utf8");
const sources = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((path) => /\.tsx?$/.test(path) && !path.startsWith("generated"))
  .map((path) => readFileSync(resolve(SRC, path), "utf8"))
  .join("\n");

describe("Spec 024 — abas, cor e navegação", () => {
  it("US1, US2 e US3: a aba do endereço decide título, cor e links", () => {
    setTestUrl("/pt-BR/planning?view=couple");
    const { container } = render(
      <ViewProvider hasCouple color="green">
        <ViewTitle couple="Planejamento do casal" individual="Planejamento individual" />
        <HeaderNav current="planning" />
      </ViewProvider>,
    );
    const accent = () => container.querySelector("[data-accent]")?.getAttribute("data-accent");
    expect(accent()).toBe("brand");
    act(() => setTestUrl("/pt-BR/planning?view=individual"));
    expect(accent()).toBe("green");
    expect(screen.getByRole("heading", { name: "Planejamento individual" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Controle" })).toHaveAttribute("href", "/pt-BR/control?view=individual");
  });

  it("US4: o rosa de usuário é diferente do da marca nos dois temas", () => {
    const values = (name: string) => [...css.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6});`, "g"))].map((m) => m[1]);
    const [brand, pink] = [values("brand"), values("user-pink")];
    expect(brand).toHaveLength(2);
    expect(pink).toHaveLength(2);
    expect(pink[0]).not.toBe(brand[0]);
    expect(pink[1]).not.toBe(brand[1]);
  });

  it("US5: Pets, Trabalho e Compras têm estilo próprio", () => {
    expect(["Pets", "Trabalho", "Compras"].map((name) => getCategoryStyle(name).key)).toEqual([
      "pets",
      "work",
      "shopping",
    ]);
  });

  it("US6: os atalhos da Home abrem na aba atual", async () => {
    render(await resolveServer(<HomeShortcuts view="couple" />));
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveAttribute(
      "href",
      "/pt-BR/planning?view=couple",
    );
  });

  it("não sobra referência às rotas removidas nem botão na cor da parte", () => {
    // Os imports de features/ (couple-planning/, couple-control/) não são rotas
    expect(sources).not.toMatch(/["'`]\/(\[lang\]\/)?(planning|control)\/couple\b/);
    expect(sources).not.toContain('variant="section"');
  });
});
