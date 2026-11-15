import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { PlanningStepper } from "@/features/couple-planning/components/planning-stepper";
import { PlanningTitle } from "@/features/couple-planning/components/planning-title";
import { resolveServer } from "../../setup/i18n";

// Indicador de etapas e título do planejamento do casal (feature 012, FR-004)

const NOTHING = { incomeSaved: false, expensesSaved: false, confirmed: false };

describe("PlanningStepper", () => {
  it("lista as três etapas num nav nomeado, com a atual marcada", async () => {
    render(await resolveServer(<PlanningStepper state={NOTHING} current="income" />));
    const nav = screen.getByRole("navigation", { name: "Etapas do planejamento" });
    const items = within(nav).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("1");
    expect(items[0]).toHaveTextContent("Receita");
    expect(items[1]).toHaveTextContent("Gastos planejados");
    expect(items[2]).toHaveTextContent("Revisão");
  });

  it("etapas futuras ficam sem link e com aria-disabled", async () => {
    render(await resolveServer(<PlanningStepper state={NOTHING} current="income" />));
    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveAttribute("aria-disabled", "true");
    expect(items[2]).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("etapas já abertas ficam com check e link para a etapa", async () => {
    const state = { incomeSaved: true, expensesSaved: true, confirmed: false };
    render(await resolveServer(<PlanningStepper state={state} current="review" />));
    expect(screen.getByRole("link", { name: "Receita" })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning/income",
    );
    expect(screen.getByRole("link", { name: "Gastos planejados" })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning/expenses",
    );
    // A etapa atual não é link
    expect(screen.queryByRole("link", { name: "Revisão" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[2]).toHaveAttribute("aria-current", "step");
  });

  it("com só a Receita salva, a Revisão continua fechada", async () => {
    const state = { incomeSaved: true, expensesSaved: false, confirmed: false };
    render(await resolveServer(<PlanningStepper state={state} current="expenses" />));
    expect(screen.getByRole("link", { name: "Receita" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[2]).toHaveAttribute("aria-disabled", "true");
  });
});

describe("PlanningTitle", () => {
  it("mostra 'Planejamento de <mês>' com o mês em minúscula", async () => {
    render(await resolveServer(<PlanningTitle month="2026-12-01" />));
    expect(screen.getByRole("heading", { name: "Planejamento de dezembro" })).toBeInTheDocument();
  });
});
