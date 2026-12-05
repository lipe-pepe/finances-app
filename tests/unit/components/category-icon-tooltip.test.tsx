import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CategoryIconTooltip } from "@/components/category-icon-tooltip";
import { renderWithI18n } from "../../setup/i18n";

// Ícone da categoria com o nome no tooltip (feature 017, US5, FR-015 e FR-016)

describe("CategoryIconTooltip", () => {
  it("o botão tem o nome da categoria como nome acessível e alvo de 44 px", () => {
    renderWithI18n(<CategoryIconTooltip categoryName="Alimentação" />);
    const button = screen.getByRole("button", { name: "Alimentação" });
    expect(button).toHaveClass("size-11");
  });

  it("não mostra o cursor de clique, porque não é clicável (feature 022, FR-028)", () => {
    renderWithI18n(<CategoryIconTooltip categoryName="Alimentação" />);
    expect(screen.getByRole("button", { name: "Alimentação" })).toHaveClass("cursor-default");
  });

  it("sem categoria, usa o texto de categoria ausente", () => {
    renderWithI18n(<CategoryIconTooltip categoryName={null} />);
    expect(screen.getByRole("button", { name: "Sem categoria" })).toBeInTheDocument();
  });

  it("abre com o foco do teclado", async () => {
    renderWithI18n(<CategoryIconTooltip categoryName="Alimentação" />);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await userEvent.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Alimentação");
  });

  it("abre com o mouse", async () => {
    renderWithI18n(<CategoryIconTooltip categoryName="Alimentação" />);
    await userEvent.hover(screen.getByRole("button", { name: "Alimentação" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Alimentação");
  });

  it("abre com o toque e fecha com um segundo toque", async () => {
    renderWithI18n(<CategoryIconTooltip categoryName="Alimentação" />);
    const button = screen.getByRole("button", { name: "Alimentação" });
    fireEvent.pointerDown(button, { pointerType: "touch" });
    fireEvent.click(button);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Alimentação");
    fireEvent.pointerDown(button, { pointerType: "touch" });
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole("tooltip")).not.toBeInTheDocument());
  });
});
