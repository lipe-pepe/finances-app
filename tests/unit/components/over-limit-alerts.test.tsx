import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OverLimitAlerts } from "@/features/couple-home/components/over-limit-alerts";
import { renderWithI18n } from "../../setup/i18n";

// Avisos de quem passou do próprio limite (feature 014, T027)

const ANA = { userId: "a", firstName: "Ana", limitCents: 600_000 };
const BRUNO = { userId: "b", firstName: "Bruno", limitCents: 400_000 };

describe("OverLimitAlerts", () => {
  it("avisa quem passou do limite, com o excesso", () => {
    renderWithI18n(<OverLimitAlerts alerts={[{ person: BRUNO, excessCents: 55_000 }]} />);
    const region = screen.getByRole("status");
    expect(region).toHaveTextContent("Bruno gastou R$ 550,00 além do planejado.");
    // O ícone é decorativo
    expect(region.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("mostra um aviso por pessoa, na ordem recebida", () => {
    renderWithI18n(
      <OverLimitAlerts
        alerts={[
          { person: ANA, excessCents: 100 },
          { person: BRUNO, excessCents: 200 },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Ana gastou");
    expect(items[1]).toHaveTextContent("Bruno gastou");
  });

  it("não renderiza nada sem avisos", () => {
    const { container } = renderWithI18n(<OverLimitAlerts alerts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("usa o idioma e a moeda do perfil", () => {
    renderWithI18n(<OverLimitAlerts alerts={[{ person: BRUNO, excessCents: 55_000 }]} />, {
      locale: "en-US",
      currency: "USD",
    });
    expect(screen.getByRole("status")).toHaveTextContent("Bruno spent $550.00 over the plan.");
  });
});
