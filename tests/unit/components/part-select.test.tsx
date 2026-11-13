import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm, useWatch } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { PartSelect } from "@/features/planning/components/part-select";
import type { PresentPart } from "@/lib/present-parts";
import { renderWithI18n } from "../../setup/i18n";

// Seletor de parte do formulário de gasto realizado (feature 009, FR-015)

function Harness({ error }: { error?: string }) {
  const { control } = useForm<{ part: PresentPart }>({ defaultValues: { part: "essentials" } });
  const part = useWatch({ control, name: "part" });
  return (
    <form>
      <PartSelect control={control} name="part" error={error} />
      <output data-testid="value">{part}</output>
    </form>
  );
}

describe("PartSelect", () => {
  it("mostra as três partes em ordem, com ponto de cor, e Gastos Essenciais escolhida", async () => {
    render(<Harness />);
    const select = screen.getByRole("combobox", { name: "Parte" });
    expect(select).toHaveTextContent("Gastos Essenciais");
    expect(select).toHaveClass("min-h-11");
    await userEvent.click(select);
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Gastos Essenciais",
      "Educação",
      "Livre",
    ]);
    expect(options[1].querySelector(".bg-part-education")).not.toBeNull();
  });

  it("atualiza o valor do formulário", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole("combobox", { name: "Parte" }));
    await userEvent.click(await screen.findByRole("option", { name: "Livre" }));
    expect(screen.getByTestId("value")).toHaveTextContent("free");
  });

  it("mostra a mensagem de erro traduzida e funciona em inglês", () => {
    renderWithI18n(<Harness error="validation.partRequired" />, { locale: "en-US" });
    expect(screen.getByRole("combobox", { name: "Part" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Select the part.")).toBeInTheDocument();
  });
});
