import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { resolveServer } from "../../setup/i18n";

// Atalhos da Home (feature 009, US5)

describe("HomeShortcuts", () => {
  it("leva ao Planejamento e ao Controle, lado a lado em telas largas", async () => {
    render(await resolveServer(<HomeShortcuts />));
    const nav = screen.getByRole("navigation", { name: "Atalhos" });
    expect(nav).toHaveClass("grid-cols-1", "tablet:grid-cols-2");
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveAttribute(
      "href",
      "/pt-BR/planning",
    );
    expect(screen.getByRole("link", { name: "Ver controle completo" })).toHaveAttribute(
      "href",
      "/pt-BR/control",
    );
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveClass("min-h-18");
  });

  it("na aba Casal, os dois atalhos levam às páginas do casal (feature 016, FR-017)", async () => {
    render(
      await resolveServer(<HomeShortcuts planningHref="/planning/couple" controlHref="/control/couple" />),
    );
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveAttribute(
      "href",
      "/pt-BR/planning/couple",
    );
    expect(screen.getByRole("link", { name: "Ver controle completo" })).toHaveAttribute(
      "href",
      "/pt-BR/control/couple",
    );
  });

  it("controlHref null esconde o atalho do Controle", async () => {
    render(await resolveServer(<HomeShortcuts controlHref={null} />));
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Ver controle completo" })).not.toBeInTheDocument();
  });
});
