import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";

// Botão padrão na cor do contexto (feature 024, FR-011)

describe("Button", () => {
  it("o padrão usa a cor, o hover e o contorno do contexto", () => {
    render(<Button>Adicionar</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-primary", "hover:bg-primary-hover", "border-primary-edge");
  });

  it("a variante section não existe", () => {
    const source = readFileSync(resolve(__dirname, "../../../src/components/ui/button.tsx"), "utf8");
    expect(source).not.toMatch(/section/);
  });
});
