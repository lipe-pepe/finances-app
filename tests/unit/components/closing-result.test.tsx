import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ClosingResult } from "@/features/month-closing/components/closing-result";
import { computeClosingResult } from "@/lib/month-closing";
import { renderWithI18n } from "../../setup/i18n";

// Bloco de resultado do Fechamento (spec 025, FR-007 e FR-008)

const saved = computeClosingResult({ plannedCents: 300_000, spentCents: 250_000 });
const over = computeClosingResult({ plannedCents: 300_000, spentCents: 312_345 });
const exact = computeClosingResult({ plannedCents: 300_000, spentCents: 300_000 });

describe("ClosingResult", () => {
  it("economizou: mensagem com o valor, estilo positivo e ícone", () => {
    const { container } = renderWithI18n(<ClosingResult result={saved} audience="individual" />);
    const message = screen.getByRole("status");
    expect(message).toHaveTextContent("Você economizou R$ 500,00, gastando menos que o planejado");
    expect(message).toHaveClass("text-income-ink");
    expect(container.querySelector("svg[aria-hidden='true']")).toBeInTheDocument();
  });

  it("além do planejado: estilo de alerta, com ícone e texto", () => {
    const { container } = renderWithI18n(<ClosingResult result={over} audience="individual" />);
    const message = screen.getByRole("status");
    expect(message).toHaveTextContent("Você gastou R$ 123,45 além do planejado");
    expect(message).toHaveClass("text-destructive");
    expect(container.querySelector("svg[aria-hidden='true']")).toBeInTheDocument();
  });

  it("exatamente o planejado: mensagem positiva, nunca 'economizou R$ 0,00'", () => {
    renderWithI18n(<ClosingResult result={exact} audience="individual" />);
    const message = screen.getByRole("status");
    expect(message).toHaveTextContent("Você gastou exatamente o planejado");
    expect(message).not.toHaveTextContent("economizou");
    expect(message).toHaveClass("text-income-ink");
  });

  it("no casal as frases ficam no plural", () => {
    const { unmount } = renderWithI18n(<ClosingResult result={saved} audience="couple" />);
    expect(screen.getByRole("status")).toHaveTextContent("Vocês economizaram R$ 500,00, gastando menos que o planejado");
    unmount();
    const second = renderWithI18n(<ClosingResult result={over} audience="couple" />);
    expect(screen.getByRole("status")).toHaveTextContent("Vocês gastaram R$ 123,45 além do planejado");
    second.unmount();
    renderWithI18n(<ClosingResult result={exact} audience="couple" />);
    expect(screen.getByRole("status")).toHaveTextContent("Vocês gastaram exatamente o planejado");
  });

  it("mostra Planejado, Gasto e Usado", () => {
    renderWithI18n(<ClosingResult result={saved} audience="individual" />);
    expect(screen.getByText("Planejado").nextSibling).toHaveTextContent("R$ 3.000,00");
    expect(screen.getByText("Gasto").nextSibling).toHaveTextContent("R$ 2.500,00");
    expect(screen.getByText("Usado").nextSibling).toHaveTextContent("83%");
  });

  it("Usado vira '—' com planejado zero", () => {
    renderWithI18n(
      <ClosingResult result={computeClosingResult({ plannedCents: 0, spentCents: 1000 })} audience="individual" />,
    );
    expect(screen.getByText("Usado").nextSibling).toHaveTextContent("—");
    expect(screen.getByRole("status")).toHaveTextContent("Você gastou R$ 10,00 além do planejado");
  });

  it("em inglês", () => {
    renderWithI18n(<ClosingResult result={saved} audience="individual" />, { locale: "en-US" });
    expect(screen.getByRole("status")).toHaveTextContent("You saved");
    expect(screen.getByText("Planned")).toBeInTheDocument();
  });
});
