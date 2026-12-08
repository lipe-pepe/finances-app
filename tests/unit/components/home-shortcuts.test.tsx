import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { resolveServer } from "../../setup/i18n";

// Atalhos da Home (feature 009, US5; em texto e com a aba desde a feature 024)

describe("HomeShortcuts", () => {
  it.each(["individual", "couple"] as const)("abre Planejamento e Controle na aba %s", async (view) => {
    render(await resolveServer(<HomeShortcuts view={view} />));
    expect(screen.getByRole("navigation", { name: "Atalhos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveAttribute(
      "href",
      `/pt-BR/planning?view=${view}`,
    );
    expect(screen.getByRole("link", { name: "Ver controle completo" })).toHaveAttribute(
      "href",
      `/pt-BR/control?view=${view}`,
    );
  });

  it("são texto com uma seta antes, alinhados à esquerda, sem borda ou fundo", async () => {
    render(await resolveServer(<HomeShortcuts view="couple" />));
    expect(screen.getByRole("navigation").className).not.toContain("justify-center");
    for (const link of screen.getAllByRole("link")) {
      expect(link.firstElementChild?.tagName).toBe("svg");
      expect(link).toHaveClass("min-h-11", "text-sm", "text-muted-foreground");
      expect(link.className).not.toMatch(/(^| )(border|bg-)/);
    }
  });
});
