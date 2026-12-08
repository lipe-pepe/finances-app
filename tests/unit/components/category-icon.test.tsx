import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CategoryIcon } from "@/components/category-icon";

describe("CategoryIcon", () => {
  it("mostra o ícone com as cores da categoria", () => {
    const { container } = render(<CategoryIcon categoryName="Moradia" />);
    const icon = container.firstElementChild as HTMLElement;
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-10", "bg-category-housing-soft", "text-category-housing");
    expect(icon.querySelector("svg")).not.toBeNull();
  });

  it("usa as cores de Vestuário (feature 022, FR-029)", () => {
    const { container } = render(<CategoryIcon categoryName="Vestuário" />);
    expect(container.firstElementChild).toHaveClass("bg-category-clothing-soft", "text-category-clothing");
  });

  it.each([
    ["Pets", "pets"],
    ["Trabalho", "work"],
    ["Compras", "shopping"],
  ])("usa as cores de %s (feature 024)", (name, key) => {
    const { container } = render(<CategoryIcon categoryName={name} />);
    expect(container.firstElementChild).toHaveClass(`bg-category-${key}-soft`, `text-category-${key}`);
  });

  it("usa o estilo de meta sem categoria", () => {
    const { container } = render(<CategoryIcon categoryName={null} />);
    expect(container.firstElementChild).toHaveClass("bg-category-none-soft", "text-category-none");
  });
});
