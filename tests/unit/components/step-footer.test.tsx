import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StepFooter } from "@/features/couple-planning/components/step-footer";

// Rodapé das etapas do planejamento do casal (feature 012, FR-005, FR-007)

describe("StepFooter", () => {
  it("mostra o aviso e o botão principal", () => {
    render(
      <StepFooter
        notice="Não se preocupe, você poderá editar os dados depois."
        primaryLabel="Salvar"
        pendingLabel="Salvando…"
        pending={false}
      />,
    );
    expect(screen.getByText("Não se preocupe, você poderá editar os dados depois.")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Salvar" });
    expect(button).toHaveAttribute("type", "submit");
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "false");
  });

  it("durante o envio o botão fica desativado, ocupado e com o texto de carregamento", () => {
    render(<StepFooter notice="aviso" primaryLabel="Salvar" pendingLabel="Salvando…" pending />);
    const button = screen.getByRole("button", { name: "Salvando…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("mostra o erro em role=alert, traduzido", () => {
    render(
      <StepFooter
        notice="aviso"
        primaryLabel="Salvar"
        pendingLabel="Salvando…"
        pending={false}
        errorKey="errors.generic"
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
  });

  it("com primaryType=button chama onPrimary e mostra os botões secundários", async () => {
    const onPrimary = vi.fn();
    render(
      <StepFooter
        notice="aviso"
        primaryLabel="Confirmar planejamento"
        pendingLabel="Confirmando…"
        pending={false}
        primaryType="button"
        onPrimary={onPrimary}
        secondary={<span>Voltar</span>}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Confirmar planejamento" }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Voltar")).toBeInTheDocument();
  });
});
