import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NoPlanClosing } from "@/features/month-closing/components/no-plan-closing";
import { renderWithI18n } from "../../setup/i18n";

// Mês encerrado sem planejamento (spec 025, US6, FR-005 e FR-030)

function renderNoPlan(props: Partial<Parameters<typeof NoPlanClosing>[0]> = {}, locale?: "en-US") {
  return renderWithI18n(
    <NoPlanClosing
      month="2026-09-01"
      newMonth="2026-11-01"
      audience="individual"
      href="/planning?view=individual"
      currentPlanned={false}
      {...props}
    />,
    { locale },
  );
}

describe("NoPlanClosing", () => {
  it("individual: a mensagem no singular e o botão com o destino da aba", () => {
    renderNoPlan();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Você não fez planejamento e controle em setembro de 2026",
    );
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute(
      "href",
      "/pt-BR/planning?view=individual",
    );
  });

  it("casal: a mensagem no plural e o botão para o fluxo do casal", () => {
    renderNoPlan({ audience: "couple", href: "/couple-planning" });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Vocês não fizeram planejamento e controle em setembro de 2026",
    );
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning",
    );
  });

  it("com o mês corrente já planejado, fica só a mensagem (FR-030)", () => {
    renderNoPlan({ currentPlanned: true });
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("em inglês", () => {
    renderNoPlan({}, "en-US");
    expect(screen.getByRole("status")).toHaveTextContent("You didn't plan and track September 2026");
    expect(screen.getByRole("link", { name: "Plan November" })).toBeInTheDocument();
  });
});
