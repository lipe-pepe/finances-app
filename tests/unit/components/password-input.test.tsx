import { createRef } from "react";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PasswordInput } from "@/components/password-input";
import { renderWithI18n } from "../../setup/i18n";

// Campo de senha com o olho (feature 018, FR-011 a FR-014)

describe("PasswordInput", () => {
  it("começa escondida, com o botão Mostrar senha", () => {
    renderWithI18n(<PasswordInput aria-label="Senha" />);
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Mostrar senha" })).toBeInTheDocument();
  });

  it("o clique mostra o texto, troca o nome do botão e de novo esconde, sem mudar o valor", async () => {
    renderWithI18n(<PasswordInput aria-label="Senha" />);
    const input = screen.getByLabelText("Senha");
    await userEvent.type(input, "segredo");

    await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("segredo");
    expect(screen.getByRole("button", { name: "Ocultar senha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ocultar senha" }).querySelector("svg")).toHaveAttribute("aria-hidden", "true");

    await userEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("segredo");
  });

  it("o botão não envia o formulário, tem 44 px e vem depois do campo na ordem do Tab", async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    renderWithI18n(
      <form onSubmit={onSubmit}>
        <PasswordInput aria-label="Senha" />
      </form>,
    );
    const button = screen.getByRole("button", { name: "Mostrar senha" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("size-11");
    await userEvent.click(button);
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.click(screen.getByLabelText("Senha"));
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Ocultar senha" })).toHaveFocus();
  });

  it("repassa o ref ao <input>", () => {
    const ref = createRef<HTMLInputElement>();
    renderWithI18n(<PasswordInput aria-label="Senha" ref={ref} />);
    expect(ref.current).toBe(screen.getByLabelText("Senha"));
  });

  it("em inglês: Show password / Hide password", async () => {
    renderWithI18n(<PasswordInput aria-label="Password" />, { locale: "en-US" });
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });
});
