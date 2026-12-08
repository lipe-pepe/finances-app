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

describe("PlanningStepper — caminhos do fluxo individual (feature 015)", () => {
  it("usa os caminhos recebidos nos links das etapas abertas", async () => {
    const state = { incomeSaved: true, expensesSaved: true, confirmed: false };
    const stepPaths = {
      income: "/personal-planning/income",
      expenses: "/personal-planning/expenses",
      review: "/personal-planning/review",
    };
    render(await resolveServer(<PlanningStepper state={state} current="review" stepPaths={stepPaths} />));
    expect(screen.getByRole("link", { name: "Receita" })).toHaveAttribute("href", "/pt-BR/personal-planning/income");
    expect(screen.getByRole("link", { name: "Gastos planejados" })).toHaveAttribute(
      "href",
      "/pt-BR/personal-planning/expenses",
    );
  });
});

describe("PlanningStepper — visual (feature 013, FR-014)", () => {
  it("círculos de size-8 com fundo opaco em todos os estados, nunca bg-background", async () => {
    const state = { incomeSaved: true, expensesSaved: false, confirmed: false };
    const { container } = render(await resolveServer(<PlanningStepper state={state} current="expenses" />));
    const badges = container.querySelectorAll("li span[aria-hidden='true'].rounded-full");
    expect(badges).toHaveLength(3);
    for (const badge of badges) {
      expect(badge).toHaveClass("size-8");
      expect(badge).not.toHaveClass("bg-background");
    }
    expect(badges[0]).toHaveClass("bg-primary");
    expect(badges[1]).toHaveClass("bg-primary-soft", "border-primary-edge");
    expect(badges[2]).toHaveClass("bg-muted");
  });

  it("a linha fica numa camada abaixo (z-0, top-4) e o conteúdo da etapa acima (z-10)", async () => {
    const { container } = render(await resolveServer(<PlanningStepper state={NOTHING} current="income" />));
    const lines = container.querySelectorAll("li > span.h-0\\.5");
    expect(lines).toHaveLength(2);
    for (const line of lines) expect(line).toHaveClass("z-0", "top-4");
    for (const item of screen.getAllByRole("listitem")) {
      expect(item.querySelector(".z-10")).not.toBeNull();
    }
  });

  it("o rótulo usa text-xs em todas as larguras e os estados seguem distinguíveis sem cor", async () => {
    const state = { incomeSaved: true, expensesSaved: false, confirmed: false };
    render(await resolveServer(<PlanningStepper state={state} current="expenses" />));
    const label = screen.getByText("Receita");
    expect(label).toHaveClass("text-xs");
    expect(label.className).not.toContain("tablet:text-sm");
    const items = screen.getAllByRole("listitem");
    expect(items[0].querySelector("svg")).not.toBeNull();
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[1]).toHaveTextContent("2");
  });
});

describe("PlanningTitle", () => {
  it("mostra 'Planejamento de <mês>' com o mês em minúscula", async () => {
    render(await resolveServer(<PlanningTitle month="2026-12-01" />));
    expect(screen.getByRole("heading", { name: "Planejamento de dezembro" })).toBeInTheDocument();
  });
});
